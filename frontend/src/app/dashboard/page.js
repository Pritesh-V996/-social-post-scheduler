'use client';
import { useEffect, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import api from '../../lib/api';

const STATUS_COLORS = {
  draft: '#999',
  scheduled: '#2563eb',
  published: '#16a34a',
  failed: '#dc2626',
};

export default function DashboardPage() {
  const router = useRouter();
  const [posts, setPosts] = useState([]);
  const [content, setContent] = useState('');
  const [scheduledFor, setScheduledFor] = useState('');
  const [error, setError] = useState('');
  const [user, setUser] = useState(null);

  const fetchPosts = useCallback(async () => {
    try {
      const { data } = await api.get('/posts');
      setPosts(data);
    } catch (err) {
      if (err.response?.status === 401) {
        localStorage.removeItem('token');
        router.push('/login');
      }
    }
  }, [router]);

  useEffect(() => {
    const storedUser = localStorage.getItem('user');
    if (!storedUser) {
      router.push('/login');
      return;
    }
    setUser(JSON.parse(storedUser));
    fetchPosts();

    // Poll every 5s so the UI reflects background job status changes
    // (scheduled -> published/failed) without needing WebSockets.
    const interval = setInterval(fetchPosts, 5000);
    return () => clearInterval(interval);
  }, [fetchPosts, router]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/posts', { content, scheduledFor });
      setContent('');
      setScheduledFor('');
      fetchPosts();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to create post');
    }
  };

  const handleDelete = async (id) => {
    try {
      await api.delete(`/posts/${id}`);
      fetchPosts();
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to delete post');
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    router.push('/login');
  };

  return (
    <div style={{ maxWidth: 700, margin: '40px auto', padding: 24 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2>Social Post Scheduler</h2>
        <div>
          <span style={{ marginRight: 12, fontSize: 14 }}>
            {user?.name} ({user?.role})
          </span>
          <button onClick={handleLogout}>Log out</button>
        </div>
      </div>

      {user?.role === 'admin' && (
        <form
          onSubmit={handleCreate}
          style={{ display: 'flex', flexDirection: 'column', gap: 8, background: '#fff', padding: 16, borderRadius: 8, marginTop: 16 }}
        >
          <textarea
            placeholder="What do you want to post?"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            required
            rows={3}
          />
          <input
            type="datetime-local"
            value={scheduledFor}
            onChange={(e) => setScheduledFor(e.target.value)}
            required
          />
          {error && <p style={{ color: 'red', fontSize: 14 }}>{error}</p>}
          <button type="submit">Schedule post</button>
        </form>
      )}

      <div style={{ marginTop: 24, display: 'flex', flexDirection: 'column', gap: 10 }}>
        {posts.length === 0 && <p>No posts yet.</p>}
        {posts.map((post) => (
          <div key={post._id} style={{ background: '#fff', padding: 14, borderRadius: 8, borderLeft: `4px solid ${STATUS_COLORS[post.status]}` }}>
            <p style={{ margin: 0 }}>{post.content}</p>
            <p style={{ margin: '6px 0 0', fontSize: 13, color: '#555' }}>
              Scheduled: {new Date(post.scheduledFor).toLocaleString()} &middot;{' '}
              <strong style={{ color: STATUS_COLORS[post.status] }}>{post.status}</strong>
            </p>
            {user?.role === 'admin' && post.status === 'scheduled' && (
              <button onClick={() => handleDelete(post._id)} style={{ marginTop: 8 }}>
                Cancel
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
