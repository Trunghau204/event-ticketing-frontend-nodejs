import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getUserWishlist, removeFromWishlist } from '../api/axios';

export default function WishlistPage() {
    const [wishlists, setWishlists] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => { loadWishlist(); }, []);

    const loadWishlist = async () => {
        try {
            const { data } = await getUserWishlist();
            setWishlists(data);
        } catch (err) {
            console.error('Failed to load wishlist');
        } finally { setLoading(false); }
    };

    const handleRemove = async (eventId) => {
        try {
            await removeFromWishlist(eventId);
            setWishlists(prev => prev.filter(w => w.event?.id !== eventId));
        } catch (err) {
            alert('Không thể xóa khỏi danh sách yêu thích');
        }
    };

    const formatDate = (dateStr) => new Date(dateStr).toLocaleDateString('vi-VN', {
        year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
    });
    const formatPrice = (p) => new Intl.NumberFormat('vi-VN').format(p) + ' VNĐ';

    if (loading) return <div className="loading">Đang tải...</div>;

    return (
        <div style={{ maxWidth: '900px', margin: '0 auto', padding: '30px 20px' }}>
            <h1 style={{ marginBottom: '24px' }}>❤️ Sự kiện yêu thích ({wishlists.length})</h1>
            {wishlists.length === 0 ? (
                <div className="empty-state" style={{ textAlign: 'center', padding: '60px' }}>
                    <p style={{ fontSize: '48px' }}>💔</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '18px' }}>Chưa có sự kiện yêu thích nào</p>
                    <Link to="/" className="btn btn-primary" style={{ marginTop: '16px', display: 'inline-block' }}>Khám phá sự kiện</Link>
                </div>
            ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                    {wishlists.map(w => w.event && (
                        <div key={w.id} style={{
                            display: 'flex', gap: '16px', padding: '16px', background: 'var(--card-bg)',
                            borderRadius: '12px', border: '1px solid var(--border-color)', alignItems: 'center'
                        }}>
                            <img src={w.event.imageUrl || `https://picsum.photos/seed/event${w.event.id}/200/120`}
                                alt={w.event.title} style={{ width: '120px', height: '80px', borderRadius: '8px', objectFit: 'cover' }}
                                onError={e => { e.target.src = `https://picsum.photos/seed/event${w.event.id}/200/120`; }} />
                            <div style={{ flex: 1 }}>
                                <Link to={`/events/${w.event.id}`} style={{ textDecoration: 'none', color: 'var(--text-primary)' }}>
                                    <h3 style={{ margin: '0 0 4px 0', fontSize: '16px' }}>{w.event.title}</h3>
                                </Link>
                                <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>
                                    📅 {formatDate(w.event.eventDate)} · 💰 {formatPrice(w.event.price)}
                                </p>
                            </div>
                            <button onClick={() => handleRemove(w.event.id)}
                                style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '20px' }}
                                title="Xóa khỏi yêu thích">♥</button>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}
