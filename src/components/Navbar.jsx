import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getNotifications, markAllNotificationsRead, getCart } from '../api/axios';

export default function Navbar() {
    const { user, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const isAdminPage = location.pathname.startsWith('/admin');

    const [notifOpen, setNotifOpen] = useState(false);
    const [notifications, setNotifications] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [cartCount, setCartCount] = useState(0);
    const notifRef = useRef(null);

    useEffect(() => {
        if (user && user.role !== 'ADMIN') {
            loadNotifications();
            loadCartCount();
        }
    }, [user, location.pathname]);

    useEffect(() => {
        const handleClick = (e) => {
            if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
        };
        document.addEventListener('mousedown', handleClick);
        return () => document.removeEventListener('mousedown', handleClick);
    }, []);

    const loadNotifications = async () => {
        try {
            const { data } = await getNotifications();
            setNotifications(data.notifications || []);
            setUnreadCount(data.unreadCount || 0);
        } catch (err) { /* ignore */ }
    };

    const loadCartCount = async () => {
        try {
            const { data } = await getCart();
            setCartCount(data.totalItems || 0);
        } catch (err) { /* ignore */ }
    };

    const handleMarkAllRead = async () => {
        try {
            await markAllNotificationsRead();
            setUnreadCount(0);
            setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
        } catch (err) { /* ignore */ }
    };

    const handleLogout = () => {
        logout();
        navigate('/');
    };

    return (
        <nav className="navbar">
            <div className="nav-container">
                <Link to={user?.role === 'ADMIN' ? '/admin/dashboard' : '/'} className="nav-logo">
                    <span className="logo-icon">🎫</span>
                    <span className="logo-text">TicketBox</span>
                </Link>

                <div className="nav-links">
                    {!isAdminPage && (
                        <Link to="/" className="nav-link">Sự kiện</Link>
                    )}

                    {user ? (
                        <>
                            {!isAdminPage && (
                                <>
                                    <Link to="/orders" className="nav-link">Đơn hàng</Link>
                                    <Link to="/wishlists" className="nav-link">❤️</Link>

                                    {/* Cart Icon */}
                                    <Link to="/cart" className="nav-link" style={{ position: 'relative' }}>
                                        🛒
                                        {cartCount > 0 && (
                                            <span style={{
                                                position: 'absolute', top: '-4px', right: '-8px', background: '#ef4444',
                                                color: 'white', borderRadius: '50%', width: '18px', height: '18px',
                                                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 'bold'
                                            }}>{cartCount}</span>
                                        )}
                                    </Link>

                                    {/* Notification Bell */}
                                    <div ref={notifRef} style={{ position: 'relative' }}>
                                        <button onClick={() => setNotifOpen(!notifOpen)} className="nav-link"
                                            style={{ background: 'none', border: 'none', cursor: 'pointer', position: 'relative', padding: '8px', color: 'inherit', fontSize: '16px' }}>
                                            🔔
                                            {unreadCount > 0 && (
                                                <span style={{
                                                    position: 'absolute', top: '0', right: '-2px', background: '#ef4444',
                                                    color: 'white', borderRadius: '50%', width: '18px', height: '18px',
                                                    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '11px', fontWeight: 'bold'
                                                }}>{unreadCount}</span>
                                            )}
                                        </button>
                                        {notifOpen && (
                                            <div style={{
                                                position: 'absolute', top: 'calc(100% + 8px)', right: 0, width: '380px',
                                                background: '#ffffff', border: '1px solid #e2e8f0',
                                                borderRadius: '16px', boxShadow: '0 20px 60px rgba(0,0,0,0.15)',
                                                zIndex: 1000, maxHeight: '420px', overflow: 'auto'
                                            }}>
                                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '14px 18px', borderBottom: '1px solid #e2e8f0' }}>
                                                    <strong>Thông báo</strong>
                                                    {unreadCount > 0 && (
                                                        <button onClick={handleMarkAllRead} style={{ background: 'none', border: 'none', color: '#6366f1', cursor: 'pointer', fontSize: '13px', fontWeight: 600 }}>
                                                            Đánh dấu tất cả đã đọc
                                                        </button>
                                                    )}
                                                </div>
                                                {notifications.length === 0 ? (
                                                    <p style={{ padding: '20px', textAlign: 'center', color: '#94a3b8' }}>Chưa có thông báo</p>
                                                ) : (
                                                    notifications.slice(0, 10).map(n => (
                                                        <div key={n.id} style={{
                                                            padding: '14px 18px', borderBottom: '1px solid #f1f5f9',
                                                            background: n.isRead ? 'transparent' : '#eef2ff',
                                                            cursor: 'pointer', transition: 'background 0.2s'
                                                        }}>
                                                            <p style={{ margin: '0 0 3px 0', fontWeight: n.isRead ? '500' : '700', fontSize: '14px', color: '#1e293b' }}>{n.title}</p>
                                                            <p style={{ margin: 0, color: '#64748b', fontSize: '13px', lineHeight: '1.4' }}>{n.message}</p>
                                                        </div>
                                                    ))
                                                )}
                                            </div>
                                        )}
                                    </div>
                                </>
                            )}

                            {user.role === 'ADMIN' && !isAdminPage && (
                                <div className="nav-dropdown">
                                    <span className="nav-link dropdown-trigger">Admin ▾</span>
                                    <div className="dropdown-menu">
                                        <Link to="/admin/dashboard" className="dropdown-item">Dashboard</Link>
                                        <Link to="/admin/users" className="dropdown-item">Quản lý Người dùng</Link>
                                        <Link to="/admin/venues" className="dropdown-item">Quản lý Venue</Link>
                                        <Link to="/admin/events" className="dropdown-item">Quản lý Sự kiện</Link>
                                        <Link to="/admin/categories" className="dropdown-item">Danh mục & Mã giảm giá</Link>
                                        <Link to="/admin/checkin" className="dropdown-item">Check-in</Link>
                                    </div>
                                </div>
                            )}

                            <div className="nav-user">
                                <Link to="/profile" className="user-badge" style={{ textDecoration: 'none', color: 'inherit' }}>
                                    <span className="user-avatar">{user.username[0].toUpperCase()}</span>
                                    {user.username}
                                </Link>
                                <button onClick={handleLogout} className="btn-logout">Đăng xuất</button>
                            </div>
                        </>
                    ) : (
                        <div className="nav-auth">
                            <Link to="/login" className="btn-login">Đăng nhập</Link>
                            <Link to="/register" className="btn-register">Đăng ký</Link>
                        </div>
                    )}
                </div>
            </div>
        </nav>
    );
}
