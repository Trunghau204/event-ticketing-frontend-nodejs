import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { getEvents, getCategories, getActivePromotions, getUserWishlist, addToWishlist, removeFromWishlist } from '../api/axios';
import { useAuth } from '../context/AuthContext';

export default function Home() {
    const { user } = useAuth();
    const [events, setEvents] = useState([]);
    const [categories, setCategories] = useState([]);
    const [promotions, setPromotions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [categoryFilter, setCategoryFilter] = useState('ALL');
    const [statusFilter, setStatusFilter] = useState('UPCOMING');
    const [copiedCode, setCopiedCode] = useState('');
    const [wishlist, setWishlist] = useState([]);

    useEffect(() => { 
        loadData(); 
    }, []);

    useEffect(() => {
        if (user) loadWishlist();
    }, [user]);

    const loadWishlist = async () => {
        try {
            const { data } = await getUserWishlist();
            setWishlist(data.map(w => w.eventId || w.event_id || (w.Event && w.Event.id)));
        } catch (err) { console.error('Failed to load wishlist', err); }
    };

    const loadData = async () => {
        try {
            const [eventsRes, catRes, promoRes] = await Promise.all([
                getEvents(), getCategories(), getActivePromotions()
            ]);
            setEvents(eventsRes.data);
            setCategories(catRes.data);
            setPromotions(promoRes.data || []);
        } catch (err) {
            console.error('Failed to load data:', err);
        } finally { setLoading(false); }
    };

    const filtered = events.filter(e => {
        const textMatch = e.title.toLowerCase().includes(search.toLowerCase()) ||
            e.venueName?.toLowerCase().includes(search.toLowerCase());
        const statusMatch = statusFilter === 'ALL' || e.status === statusFilter;
        const catMatch = categoryFilter === 'ALL' || String(e.category_id) === categoryFilter;
        return textMatch && statusMatch && catMatch;
    });

    const formatDate = (dateStr) => {
        const d = new Date(dateStr);
        return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    };

    const formatPrice = (p) => new Intl.NumberFormat('vi-VN').format(p) + ' VNĐ';

    const copyPromoCode = (code) => {
        navigator.clipboard.writeText(code);
        setCopiedCode(code);
        setTimeout(() => setCopiedCode(''), 2000);
    };

    const toggleWishlist = async (e, eventId) => {
        e.preventDefault();
        e.stopPropagation();
        if (!user) {
            alert('Vui lòng đăng nhập để thêm vào danh sách yêu thích!');
            return;
        }
        try {
            if (wishlist.includes(eventId)) {
                await removeFromWishlist(eventId);
                setWishlist(prev => prev.filter(id => id !== eventId));
            } else {
                await addToWishlist(eventId);
                setWishlist(prev => [...prev, eventId]);
            }
        } catch (err) {
            console.error('Lỗi wishlist', err);
        }
    };

    if (loading) return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', flexDirection: 'column', gap: '16px' }}>
            <div className="loading-spinner"></div>
            <p style={{ color: '#94a3b8', fontSize: '16px' }}>Đang tải sự kiện...</p>
        </div>
    );

    const upcomingEvents = events.filter(e => e.status === 'UPCOMING').slice(0, 3);

    return (
        <div style={{ background: '#f8fafc', minHeight: '100vh' }}>
            {/* ===== HERO ===== */}
            <section style={{
                background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 50%, #a855f7 100%)',
                padding: '80px 24px 60px', textAlign: 'center', position: 'relative', overflow: 'hidden'
            }}>
                {/* Decorative circles */}
                <div style={{ position: 'absolute', top: '-80px', left: '-80px', width: '250px', height: '250px', borderRadius: '50%', background: 'rgba(255,255,255,0.05)' }} />
                <div style={{ position: 'absolute', bottom: '-60px', right: '-60px', width: '300px', height: '300px', borderRadius: '50%', background: 'rgba(255,255,255,0.04)' }} />
                <div style={{ position: 'absolute', top: '30%', right: '15%', width: '120px', height: '120px', borderRadius: '50%', background: 'rgba(255,255,255,0.06)' }} />

                <div style={{ maxWidth: '700px', margin: '0 auto', position: 'relative', zIndex: 1 }}>
                    <h1 style={{ fontSize: '52px', fontWeight: 800, color: 'white', lineHeight: 1.15, marginBottom: '16px', letterSpacing: '-1px' }}>
                        Khám Phá Sự Kiện<br />
                        <span style={{ background: 'linear-gradient(90deg, #fbbf24, #f472b6, #60a5fa)', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Tuyệt Vời</span>
                    </h1>
                    <p style={{ fontSize: '18px', color: 'rgba(255,255,255,0.8)', marginBottom: '36px', lineHeight: 1.6 }}>
                        Đặt vé nhanh chóng, an toàn cho hàng trăm sự kiện hấp dẫn trên khắp Việt Nam
                    </p>

                    {/* Search */}
                    <div style={{ maxWidth: '560px', margin: '0 auto', position: 'relative' }}>
                        <span style={{ position: 'absolute', left: '20px', top: '50%', transform: 'translateY(-50%)', fontSize: '18px', zIndex: 2 }}>🔍</span>
                        <input
                            type="text" placeholder="Tìm kiếm sự kiện, địa điểm..." value={search}
                            onChange={e => setSearch(e.target.value)}
                            style={{
                                width: '100%', padding: '16px 24px 16px 52px', borderRadius: '16px',
                                border: 'none', fontSize: '16px', background: 'rgba(255,255,255,0.95)',
                                color: '#1e293b', outline: 'none', boxShadow: '0 8px 32px rgba(0,0,0,0.15)',
                                fontFamily: 'inherit'
                            }}
                        />
                    </div>

                    {/* Stats */}
                    <div style={{ display: 'flex', justifyContent: 'center', gap: '48px', marginTop: '40px' }}>
                        {[
                            { num: events.length, label: 'Sự kiện' },
                            { num: [...new Set(events.map(e => e.venueName))].length, label: 'Địa điểm' },
                            { num: events.reduce((sum, e) => sum + (e.totalSeats || 0), 0).toLocaleString(), label: 'Chỗ ngồi' },
                        ].map((s, i) => (
                            <div key={i} style={{ textAlign: 'center' }}>
                                <div style={{ fontSize: '28px', fontWeight: 800, color: 'white' }}>{s.num}</div>
                                <div style={{ fontSize: '13px', color: 'rgba(255,255,255,0.7)', marginTop: '2px' }}>{s.label}</div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 24px' }}>

                {/* ===== PROMO BANNERS ===== */}
                {promotions.length > 0 && (
                    <section style={{ margin: '-30px 0 32px', position: 'relative', zIndex: 2 }}>
                        <div className="promo-slider" style={{
                            display: 'flex', gap: '16px', overflowX: 'auto', paddingBottom: '12px',
                            scrollSnapType: 'x mandatory', scrollbarWidth: 'none', msOverflowStyle: 'none'
                        }}>
                            {promotions.map(p => (
                                <div key={p.id} style={{
                                    flex: '0 0 auto', width: '340px', scrollSnapAlign: 'start',
                                    background: 'linear-gradient(135deg, #ffffff 0%, #f0f4ff 100%)',
                                    borderRadius: '16px', padding: '20px 24px',
                                    border: '1px solid #e0e7ff',
                                    boxShadow: '0 4px 20px rgba(99, 102, 241, 0.08)',
                                    display: 'flex', alignItems: 'center', gap: '16px',
                                    transition: 'transform 0.2s, box-shadow 0.2s', cursor: 'pointer',
                                }}>
                                    <div style={{
                                        width: '50px', height: '50px', borderRadius: '12px',
                                        background: 'linear-gradient(135deg, #6366f1, #a855f7)',
                                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                                        fontSize: '22px', flexShrink: 0
                                    }}>🎟️</div>
                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        <p style={{ margin: 0, fontWeight: 700, fontSize: '15px', color: '#1e293b' }}>
                                            {p.discountType === 'PERCENTAGE' ? `Giảm ${p.discountValue}%` : `Giảm ${formatPrice(p.discountValue)}`}
                                        </p>
                                        <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#64748b', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                                            {p.description}
                                        </p>
                                    </div>
                                    <button onClick={() => copyPromoCode(p.code)} style={{
                                        padding: '8px 16px', borderRadius: '10px', border: '2px dashed #6366f1',
                                        background: copiedCode === p.code ? '#6366f1' : 'transparent',
                                        color: copiedCode === p.code ? 'white' : '#6366f1',
                                        fontWeight: 700, fontSize: '13px', cursor: 'pointer',
                                        fontFamily: 'monospace', letterSpacing: '1px', transition: 'all 0.2s', whiteSpace: 'nowrap'
                                    }}>
                                        {copiedCode === p.code ? '✓ Đã copy' : p.code}
                                    </button>
                                </div>
                            ))}
                        </div>
                    </section>
                )}

                {/* ===== CATEGORY TABS ===== */}
                <section style={{ marginBottom: '32px' }}>
                    <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center' }}>
                        <button onClick={() => setCategoryFilter('ALL')} style={{
                            padding: '10px 22px', borderRadius: '12px', border: 'none', cursor: 'pointer', fontWeight: 600,
                            fontSize: '14px', fontFamily: 'inherit', transition: 'all 0.2s',
                            background: categoryFilter === 'ALL' ? '#4f46e5' : '#ffffff',
                            color: categoryFilter === 'ALL' ? 'white' : '#475569',
                            boxShadow: categoryFilter === 'ALL' ? '0 4px 14px rgba(79,70,229,0.35)' : '0 1px 3px rgba(0,0,0,0.06)',
                        }}>Tất cả</button>
                        {categories.map(c => (
                            <button key={c.id} onClick={() => setCategoryFilter(String(c.id))} style={{
                                padding: '10px 22px', borderRadius: '12px', border: 'none', cursor: 'pointer', fontWeight: 600,
                                fontSize: '14px', fontFamily: 'inherit', transition: 'all 0.2s',
                                background: categoryFilter === String(c.id) ? '#4f46e5' : '#ffffff',
                                color: categoryFilter === String(c.id) ? 'white' : '#475569',
                                boxShadow: categoryFilter === String(c.id) ? '0 4px 14px rgba(79,70,229,0.35)' : '0 1px 3px rgba(0,0,0,0.06)',
                            }}>{c.icon} {c.name}</button>
                        ))}

                        {/* Status filter */}
                        <div style={{ marginLeft: 'auto' }}>
                            <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}
                                style={{
                                    padding: '10px 18px', borderRadius: '12px', border: '1px solid #e2e8f0',
                                    background: '#ffffff', color: '#475569', fontSize: '14px', fontWeight: 600,
                                    cursor: 'pointer', fontFamily: 'inherit', outline: 'none'
                                }}>
                                <option value="ALL">Tất cả trạng thái</option>
                                <option value="UPCOMING">Sắp diễn ra</option>
                                <option value="COMPLETED">Đã kết thúc</option>
                                <option value="CANCELLED">Đã hủy</option>
                            </select>
                        </div>
                    </div>
                </section>

                {/* ===== EVENTS GRID ===== */}
                <section style={{ paddingBottom: '60px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h2 style={{ fontSize: '22px', fontWeight: 700, color: '#1e293b', margin: 0 }}>
                            {statusFilter === 'UPCOMING' ? '🔥 Sự kiện sắp diễn ra' :
                                statusFilter === 'COMPLETED' ? '✅ Sự kiện đã kết thúc' :
                                    statusFilter === 'CANCELLED' ? '❌ Sự kiện đã hủy' :
                                        '📋 Tất cả sự kiện'}
                        </h2>
                        <span style={{ fontSize: '14px', color: '#94a3b8', fontWeight: 600 }}>{filtered.length} kết quả</span>
                    </div>

                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '24px' }}>
                        {filtered.map(event => (
                            <Link to={`/events/${event.id}`} key={event.id} style={{
                                textDecoration: 'none', color: 'inherit', background: '#ffffff',
                                borderRadius: '20px', overflow: 'hidden', transition: 'all 0.3s',
                                boxShadow: '0 1px 4px rgba(0,0,0,0.04)', border: '1px solid #f1f5f9',
                            }}
                            onMouseEnter={e => { e.currentTarget.style.transform = 'translateY(-6px)'; e.currentTarget.style.boxShadow = '0 12px 40px rgba(99,102,241,0.12)'; e.currentTarget.style.borderColor = '#c7d2fe'; }}
                            onMouseLeave={e => { e.currentTarget.style.transform = 'translateY(0)'; e.currentTarget.style.boxShadow = '0 1px 4px rgba(0,0,0,0.04)'; e.currentTarget.style.borderColor = '#f1f5f9'; }}
                            >
                                {/* Image */}
                                <div style={{ position: 'relative', height: '200px', overflow: 'hidden' }}>
                                    <img src={event.imageUrl || `https://picsum.photos/seed/event${event.id}/400/200`}
                                        alt={event.title}
                                        onError={e => { e.target.src = `https://picsum.photos/seed/event${event.id}/400/200`; }}
                                        style={{ width: '100%', height: '100%', objectFit: 'cover', transition: 'transform 0.5s' }}
                                    />
                                    {/* Status */}
                                    <span style={{
                                        position: 'absolute', top: '12px', left: '12px',
                                        padding: '5px 14px', borderRadius: '10px', fontSize: '12px', fontWeight: 700,
                                        background: event.status === 'UPCOMING' ? '#10b981' : event.status === 'COMPLETED' ? '#64748b' : '#ef4444',
                                        color: 'white', letterSpacing: '0.3px'
                                    }}>
                                        {event.status === 'UPCOMING' ? 'Sắp diễn ra' : event.status === 'COMPLETED' ? 'Đã kết thúc' : 'Đã hủy'}
                                    </span>
                                    {/* Category tag */}
                                    {event.categoryName && (
                                        <span style={{
                                            position: 'absolute', bottom: '12px', left: '12px',
                                            padding: '5px 12px', borderRadius: '10px', fontSize: '11px', fontWeight: 600,
                                            background: 'rgba(255,255,255,0.92)', color: '#4f46e5', backdropFilter: 'blur(4px)',
                                            boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
                                        }}>{event.categoryName}</span>
                                    )}
                                    {/* Wishlist Heart */}
                                    <button 
                                        onClick={(e) => toggleWishlist(e, event.id)}
                                        style={{
                                            position: 'absolute', top: '12px', right: '12px',
                                            width: '36px', height: '36px', borderRadius: '50%',
                                            background: 'rgba(255,255,255,0.9)', border: 'none',
                                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                                            cursor: 'pointer', zIndex: 3, backdropFilter: 'blur(4px)',
                                            boxShadow: '0 2px 10px rgba(0,0,0,0.1)',
                                            fontSize: '18px', transition: 'all 0.2s', padding: 0
                                        }}
                                        title={wishlist.includes(event.id) ? "Bỏ yêu thích" : "Đã yêu thích"}
                                        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
                                        onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                                    >
                                        <span style={{ filter: wishlist.includes(event.id) ? 'none' : 'grayscale(100%) opacity(40%)', transform: 'translateY(1px)' }}>❤️</span>
                                    </button>
                                    {/* Price */}
                                    <div style={{
                                        position: 'absolute', bottom: '12px', right: '12px',
                                        padding: '6px 14px', borderRadius: '10px',
                                        background: 'rgba(255,255,255,0.95)', color: '#4f46e5',
                                        fontWeight: 800, fontSize: '14px', boxShadow: '0 2px 8px rgba(0,0,0,0.08)'
                                    }}>từ {formatPrice(event.price)}</div>
                                </div>

                                {/* Info */}
                                <div style={{ padding: '20px' }}>
                                    <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#1e293b', marginBottom: '12px', lineHeight: 1.4 }}>{event.title}</h3>
                                    <div style={{ display: 'flex', flexDirection: 'column', gap: '7px' }}>
                                        <span style={{ fontSize: '13px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span style={{ width: '18px', textAlign: 'center' }}>📅</span> {formatDate(event.eventDate)}
                                        </span>
                                        <span style={{ fontSize: '13px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                            <span style={{ width: '18px', textAlign: 'center' }}>📍</span> {event.venueName}
                                        </span>
                                        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '4px' }}>
                                            <span style={{ fontSize: '13px', color: '#64748b', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                                <span style={{ width: '18px', textAlign: 'center' }}>💺</span> Còn {event.availableSeats}/{event.totalSeats}
                                            </span>
                                            {/* Availability bar */}
                                            <div style={{ width: '80px', height: '6px', borderRadius: '3px', background: '#f1f5f9', overflow: 'hidden' }}>
                                                <div style={{
                                                    width: `${Math.max(5, (event.availableSeats / event.totalSeats) * 100)}%`,
                                                    height: '100%', borderRadius: '3px',
                                                    background: event.availableSeats / event.totalSeats > 0.5 ? '#10b981' :
                                                        event.availableSeats / event.totalSeats > 0.2 ? '#f59e0b' : '#ef4444',
                                                    transition: 'width 0.5s'
                                                }} />
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </Link>
                        ))}
                    </div>

                    {filtered.length === 0 && (
                        <div style={{ textAlign: 'center', padding: '80px 20px' }}>
                            <p style={{ fontSize: '48px', marginBottom: '12px' }}>🎭</p>
                            <p style={{ fontSize: '18px', color: '#94a3b8', fontWeight: 500 }}>Không tìm thấy sự kiện nào</p>
                            <button onClick={() => { setSearch(''); setCategoryFilter('ALL'); setStatusFilter('ALL'); }}
                                style={{
                                    marginTop: '16px', padding: '10px 24px', borderRadius: '12px',
                                    border: 'none', background: '#4f46e5', color: 'white',
                                    fontWeight: 600, cursor: 'pointer', fontSize: '14px', fontFamily: 'inherit'
                                }}>Xóa bộ lọc</button>
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}
