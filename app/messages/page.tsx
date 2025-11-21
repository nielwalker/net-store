'use client'

import { useEffect, useState, useRef } from 'react'
import { useAuth } from '@/components/AuthProvider'
import Layout from '@/components/Layout'
import { supabase } from '@/lib/supabase'
import { Message, UserProfile } from '@/lib/types'

export default function MessagesPage() {
  const { user, userProfile } = useAuth()
  const [messages, setMessages] = useState<Message[]>([])
  const [conversations, setConversations] = useState<UserProfile[]>([])
  const [selectedUser, setSelectedUser] = useState<string | null>(null)
  const [newMessage, setNewMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (user) {
      fetchConversations()
      
      // Set up real-time subscription for conversations
      const conversationsChannel = supabase
        .channel('messages_conversations')
        .on('postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages',
            filter: `sender_id=eq.${user.id} OR receiver_id=eq.${user.id}`,
          },
          () => {
            fetchConversations()
          }
        )
        .subscribe()

      return () => {
        conversationsChannel.unsubscribe()
      }
    }
  }, [user])

  useEffect(() => {
    if (selectedUser) {
      fetchMessages(selectedUser)
      // Set up real-time subscription
      const channel = supabase
        .channel(`messages:${selectedUser}`)
        .on('postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'messages',
            filter: `sender_id=eq.${selectedUser} OR receiver_id=eq.${selectedUser}`,
          },
          () => {
            fetchMessages(selectedUser)
          }
        )
        .subscribe()

      return () => {
        channel.unsubscribe()
      }
    }
  }, [selectedUser, user])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }

  const fetchConversations = async () => {
    if (!user) return

    if (userProfile?.role === 'admin') {
      // Admin sees all users who have messaged
      const { data } = await supabase
        .from('messages')
        .select('sender_id, receiver_id')
        .or(`sender_id.eq.${user.id},receiver_id.eq.${user.id}`)

      if (data) {
        const userIds = new Set<string>()
        data.forEach(msg => {
          if (msg.sender_id !== user.id) userIds.add(msg.sender_id)
          if (msg.receiver_id !== user.id) userIds.add(msg.receiver_id)
        })

        if (userIds.size > 0) {
          const { data: profiles } = await supabase
            .from('user_profiles')
            .select('*')
            .in('id', Array.from(userIds))

          if (profiles) {
            setConversations(profiles)
            if (profiles.length > 0 && !selectedUser) {
              setSelectedUser(profiles[0].id)
            }
          }
        }
      }
    } else {
      // Regular users see admin
      const { data: admin } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('role', 'admin')
        .limit(1)
        .single()

      if (admin) {
        setConversations([admin])
        if (!selectedUser) {
          setSelectedUser(admin.id)
        }
      }
    }
    setLoading(false)
  }

  const fetchMessages = async (otherUserId: string) => {
    if (!user) return

    const { data, error } = await supabase
      .from('messages')
      .select(`
        *,
        sender:user_profiles!messages_sender_id_fkey(*),
        receiver:user_profiles!messages_receiver_id_fkey(*)
      `)
      .or(`and(sender_id.eq.${user.id},receiver_id.eq.${otherUserId}),and(sender_id.eq.${otherUserId},receiver_id.eq.${user.id})`)
      .order('created_at', { ascending: true })

    if (data && !error) {
      setMessages(data as Message[])
      
      // Mark messages as read
      await supabase
        .from('messages')
        .update({ read: true })
        .eq('receiver_id', user.id)
        .eq('sender_id', otherUserId)
        .eq('read', false)
    }
  }

  const sendMessage = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !selectedUser || !newMessage.trim()) return

    const { error } = await supabase
      .from('messages')
      .insert({
        sender_id: user.id,
        receiver_id: selectedUser,
        message: newMessage,
      })

    if (!error) {
      // Create notification for the receiver
      await supabase
        .from('notifications')
        .insert({
          user_id: selectedUser,
          message: `New message from ${userProfile?.full_name || user.email}`,
          order_id: null,
        })

      setNewMessage('')
      fetchMessages(selectedUser)
    }
  }

  if (loading) {
    return (
      <Layout>
        <div className="container mt-4">
          <div className="text-center">
            <div className="spinner-border" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        </div>
      </Layout>
    )
  }

  const selectedConversation = conversations.find(c => c.id === selectedUser)

  return (
    <Layout>
      <div className="container mt-4">
        <h2 className="mb-4">Messages</h2>
        <div className="row" style={{ height: '600px' }}>
          <div className="col-md-3 border-end">
            <h5>Conversations</h5>
            <div className="list-group">
              {conversations.map((conversation) => (
                <button
                  key={conversation.id}
                  className={`list-group-item list-group-item-action ${
                    selectedUser === conversation.id ? 'active' : ''
                  }`}
                  onClick={() => setSelectedUser(conversation.id)}
                >
                  {conversation.full_name || conversation.email}
                  {conversation.role === 'admin' && (
                    <span className="badge bg-primary ms-2">Admin</span>
                  )}
                </button>
              ))}
            </div>
          </div>
          <div className="col-md-9 d-flex flex-column">
            {selectedConversation ? (
              <>
                <div className="border-bottom p-3">
                  <h5>{selectedConversation.full_name || selectedConversation.email}</h5>
                </div>
                <div className="flex-grow-1 overflow-auto p-3" style={{ maxHeight: '400px' }}>
                  {messages.map((message) => (
                    <div
                      key={message.id}
                      className={`message-bubble ${
                        message.sender_id === user?.id ? 'message-sent' : 'message-received'
                      }`}
                    >
                      <p className="mb-0">{message.message}</p>
                      <small className="d-block mt-1 opacity-75">
                        {new Date(message.created_at).toLocaleString()}
                      </small>
                    </div>
                  ))}
                  <div ref={messagesEndRef} />
                </div>
                <form onSubmit={sendMessage} className="border-top p-3">
                  <div className="input-group">
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Type a message..."
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                    />
                    <button className="btn btn-primary" type="submit">
                      Send
                    </button>
                  </div>
                </form>
              </>
            ) : (
              <div className="d-flex align-items-center justify-content-center h-100">
                <p className="text-muted">Select a conversation to start messaging</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </Layout>
  )
}

