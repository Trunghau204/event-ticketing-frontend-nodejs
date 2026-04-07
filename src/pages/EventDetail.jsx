import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { getEvent, getEventSeats, reserveSeats, simulatePayment, getPaymentUrl, checkWishlist, addToWishlist, removeFromWishlist, getReviewsByEvent, createReview, addToCart, validatePromoCode } from '../api/axios';
import { useAuth } from '../context/AuthContext';
import SeatMap from '../components/SeatMap';

export default function EventDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { user } = useAuth();
    const [event, setEvent] = useState(null);
    const [seats, setSeats] = useState([]);
    const [selectedSeats, setSelectedSeats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [reserving, setReserving] = useState(false);
    const [payingStripe, setPayingStripe] = useState(false);
    const [payingSimulated, setPayingSimulated] = useState(false);
    const [error, setError] = useState('');
    const [reservedOrder, setReservedOrder] = useState(null);

    // New features
    const [isWishlisted, setIsWishlisted] = useState(false);
    const [reviews, setReviews] = useState([]);
    const [avgRating, setAvgRating] = useState(0);
    const [totalReviews, setTotalReviews] = useState(0);
    const [newRating, setNewRating] = useState(5);
    const [newComment, setNewComment] = useState('');
    const [addingToCart, setAddingToCart] = useState(false);
    const [cartMsg, setCartMsg] = useState('');

    // Promo code for direct checkout
    const [promoCode, setPromoCode] = useState('');
    const [promoResult, setPromoResult] = useState(null);
    const [promoError, setPromoError] = useState('');

    useEffect(() => { loadData(); }, [id]);

    const loadData = async () => {
        try {
            const [eventRes, seatsRes] = await Promise.all([getEvent(id), getEventSeats(id)]);
            setEvent(eventRes.data);
            setSeats(seatsRes.data);
            // Load reviews
            try {
                const { data } = await getReviewsByEvent(id);
                setReviews(data.reviews || []);
                setAvgRating(data.averageRating || 0);
                setTotalReviews(data.totalReviews || 0);
            } catch (e) { /* ignore */ }
            // Check wishlist
            if (user) {
                try {
                    const { data } = await checkWishlist(id);
                    setIsWishlisted(data.isWishlisted);
                } catch (e) { /* ignore */ }
            }
        } catch (err) {
            setError('Không thể tải thông tin sự kiện');
        } finally { setLoading(false); }
    };

    const handleToggleWishlist = async () => {
        if (!user) { navigate('/login'); return; }
        try {
            if (isWishlisted) {
                await removeFromWishlist(id);
                setIsWishlisted(false);
            } else {
                await addToWishlist(parseInt(id));
                setIsWishlisted(true);
            }
        } catch (err) { setError(err.response?.data?.message || 'Lỗi'); }
    };

    const handleSubmitReview = async (e) => {
        e.preventDefault();
        if (!user) { navigate('/login'); return; }
        try {
            await createReview({ eventId: parseInt(id), rating: newRating, comment: newComment });
            setNewComment('');
            // Reload reviews
            const { data } = await getReviewsByEvent(id);
            setReviews(data.reviews || []);
            setAvgRating(data.averageRating || 0);
            setTotalReviews(data.totalReviews || 0);
        } catch (err) { alert(err.response?.data?.message || 'Không thể gửi đánh giá'); }
    };

    const handleAddSelectedToCart = async () => {
        if (!user) { navigate('/login'); return; }
        if (selectedSeats.length === 0) return;
        setAddingToCart(true);
        setCartMsg('');
        try {
            for (const seatId of selectedSeats) {
                await addToCart({ eventSeatId: seatId, eventId: parseInt(id) });
            }
            setCartMsg(`Đã thêm ${selectedSeats.length} ghế vào giỏ hàng! 🛒`);
            setSelectedSeats([]);
        } catch (err) {
            setCartMsg(err.response?.data?.message || 'Lỗi thêm vào giỏ');
        } finally { setAddingToCart(false); }
    };

    const handleSeatClick = (seat) => {
        if (seat.status !== 'AVAILABLE') return;
        setSelectedSeats(prev =>
            prev.includes(seat.id)
                ? prev.filter(sid => sid !== seat.id)
                : [...prev, seat.id]
        );
    };

    const getSelectedSeatNames = () => seats.filter(s => selectedSeats.includes(s.id)).map(s => `${s.rowLabel}${s.colNumber}`).join(', ');
    const getSelectedTotal = () => seats.filter(s => selectedSeats.includes(s.id)).reduce((sum, s) => sum + s.price, 0);

    const handleValidatePromo = async () => {
        setPromoError('');
        setPromoResult(null);
        if (!promoCode.trim()) return;
        try {
            const { data } = await validatePromoCode({ code: promoCode, orderTotal: getSelectedTotal() });
            setPromoResult(data);
        } catch (err) {
            setPromoError(err.response?.data?.message || 'Mã không hợp lệ');
        }
    };

    const handleReserve = async () => {
        if (!user) { navigate('/login'); return; }
        if (selectedSeats.length === 0) return;
        setReserving(true);
        setError('');
        try {
            const payload = { eventId: parseInt(id), eventSeatIds: selectedSeats };
            if (promoCode.trim()) {
                payload.promotionCode = promoCode.trim();
            } else if (promoResult?.code) {
                payload.promotionCode = promoResult.code;
            }

            const { data } = await reserveSeats(payload);
            setReservedOrder(data);
        } catch (err) {
            setError(err.response?.data?.error || err.response?.data?.message || 'Đặt ghế thất bại!');
            loadData();
        } finally { setReserving(false); }
    };

    const handleStripePayment = async () => {
        if (!reservedOrder) return;
        setPayingStripe(true);
        setError('');
        try {
            const { data } = await getPaymentUrl(reservedOrder.id);
            if (data && data.url) window.location.href = data.url;
        } catch (err) {
            setError(err.response?.data?.error || err.response?.data?.message || 'Lỗi kết nối Stripe');
        } finally { setPayingStripe(false); }
    };

    const handleSimulatePayment = async () => {
        if (!reservedOrder) return;
        setPayingSimulated(true);
        setError('');
        try {
            await simulatePayment(reservedOrder.id);
            navigate('/payment-result?simulated=true&orderId=' + reservedOrder.id);
        } catch (err) {
            setError(err.response?.data?.error || 'Thanh toán thất bại!');
        } finally { setPayingSimulated(false); }
    };

    const getSelectedBreakdown = () => {
        const groups = {};
        seats.filter(s => selectedSeats.includes(s.id)).forEach(s => {
            const key = s.seatType;
            if (!groups[key]) groups[key] = { count: 0, price: s.price, type: s.seatType };
            groups[key].count++;
        });
        return Object.values(groups).map(g => `${g.count}× ${g.type} (${formatPrice(g.price)})`).join(' + ');
    };
    const getMinPrice = () => { if (seats.length === 0) return event.price; return Math.min(...seats.map(s => s.price).filter(p => p > 0)); };
    const formatDate = (dateStr) => new Date(dateStr).toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit' });
    const formatPrice = (price) => new Intl.NumberFormat('vi-VN').format(price) + ' VNĐ';

    if (loading) return <div className="loading">Đang tải...</div>;
    if (!event) return <div className="loading">Sự kiện không tồn tại</div>;

    return (
        <div className="event-detail-page">
            {/* Event Header */}
            <div className="event-header">
                <div className="event-header-bg">
                    <img src={event.imageUrl || `https://picsum.photos/seed/event${event.id}/1200/400`} alt={event.title}
                        onError={e => { e.target.src = `https://picsum.photos/seed/event${event.id}/1200/400`; }} />
                </div>
                <div className="event-header-content">
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                        <span className="event-status-badge">{event.status}</span>
                        {totalReviews > 0 && (
                            <span style={{ background: 'rgba(255,193,7,0.2)', color: '#ffc107', padding: '4px 12px', borderRadius: '20px', fontSize: '14px', fontWeight: 'bold' }}>
                                ⭐ {avgRating} ({totalReviews} đánh giá)
                            </span>
                        )}
                    </div>
                    <h1>{event.title}</h1>
                    <div className="event-header-meta">
                        <span>📅 {formatDate(event.eventDate)}</span>
                        <span>📍 {event.venueName} - {event.venueAddress}</span>
                        <span>💰 Từ {formatPrice(getMinPrice())} / vé</span>
                    </div>
                    {/* Wishlist Button */}
                    <button onClick={handleToggleWishlist}
                        style={{
                            marginTop: '12px', padding: '8px 20px', borderRadius: '20px', border: 'none', cursor: 'pointer',
                            background: isWishlisted ? '#ef4444' : 'rgba(255,255,255,0.2)', color: 'white', fontSize: '14px', fontWeight: 'bold',
                            transition: 'all 0.2s'
                        }}>
                        {isWishlisted ? '♥ Đã yêu thích' : '♡ Thêm yêu thích'}
                    </button>
                </div>
            </div>

            <div className="event-detail-body">
                {/* Description */}
                <div className="event-description">
                    <h2>Thông tin sự kiện</h2>
                    <p>{event.description}</p>
                </div>

                {error && <div className="alert alert-error">{error}</div>}
                {cartMsg && <div className="alert" style={{ background: 'rgba(16,185,129,0.1)', border: '1px solid #10b981', color: '#10b981', padding: '12px 16px', borderRadius: '8px', marginBottom: '16px' }}>{cartMsg}</div>}

                {/* Payment Options - shown after reservation */}
                {reservedOrder && (
                    <div className="payment-options">
                        <h2>💳 Chọn phương thức thanh toán</h2>
                        <p style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
                            Đơn hàng #{reservedOrder.id} — Ghế: {reservedOrder.seats?.join(', ')} — Tổng: {formatPrice(reservedOrder.totalAmount)}
                        </p>
                        <div className="payment-buttons">
                            <button className="btn btn-lg"
                                style={{ background: 'linear-gradient(135deg, #635bff, #7a73ff)', color: 'white' }}
                                onClick={handleStripePayment} disabled={payingStripe || payingSimulated}>
                                {payingStripe ? 'Đang xử lý...' : '💳 Thanh toán Stripe'}
                            </button>
                            <button className="btn btn-lg"
                                style={{ background: 'linear-gradient(135deg, #10b981, #059669)', color: 'white' }}
                                onClick={handleSimulatePayment} disabled={payingStripe || payingSimulated}>
                                {payingSimulated ? 'Đang xử lý...' : '⚡ Thanh toán giả lập (Demo)'}
                            </button>
                        </div>
                        <p className="form-hint" style={{ marginTop: '12px' }}>
                            💡 Stripe test mode — dùng thẻ test: <strong>4242 4242 4242 4242</strong>, MM/YY bất kỳ, CVC bất kỳ
                        </p>
                    </div>
                )}

                {/* Seat Selection - hide after reservation */}
                {!reservedOrder && (
                    <>
                        <div className="seat-selection-section">
                            <h2>Chọn ghế ngồi</h2>
                            <p className="seat-availability">
                                Còn <strong>{event.availableSeats}</strong> / {event.totalSeats} ghế trống
                            </p>
                            <SeatMap seats={seats} selectedSeats={selectedSeats} onSeatClick={handleSeatClick} />
                        </div>

                        {/* Booking Summary */}
                        {selectedSeats.length > 0 && (
                            <div className="booking-summary" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '24px' }}>
                                    <div className="summary-info" style={{ flex: 1, minWidth: '250px' }}>
                                        <h3>Tóm tắt đặt vé</h3>
                                        <p><strong>Ghế đã chọn:</strong> {getSelectedSeatNames()}</p>
                                        <p><strong>Chi tiết:</strong> {getSelectedBreakdown()}</p>
                                        <p style={{ margin: '8px 0', display: 'flex', justifyContent: 'space-between' }}>
                                            <span>Tạm tính:</span> <strong>{formatPrice(getSelectedTotal())}</strong>
                                        </p>
                                        {promoResult && parseInt(promoResult.discountAmount) > 0 && (
                                            <p style={{ margin: '8px 0', display: 'flex', justifyContent: 'space-between', color: '#10b981' }}>
                                                <span>Giảm giá ({promoResult.code}):</span> <strong>-{formatPrice(promoResult.discountAmount)}</strong>
                                            </p>
                                        )}
                                        <p className="summary-total" style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', marginTop: '12px' }}>
                                            <strong>Tổng cộng:</strong> {formatPrice(Math.max(0, getSelectedTotal() - (promoResult?.discountAmount || 0)))}
                                        </p>
                                    </div>

                                    <div style={{ flex: 1, minWidth: '250px', background: 'var(--bg-surface)', padding: '16px', borderRadius: '12px' }}>
                                        <h4 style={{ margin: '0 0 12px 0', fontSize: '14px' }}>🎟️ Mã giảm giá</h4>
                                        <div style={{ display: 'flex', gap: '8px' }}>
                                            <input type="text" placeholder="Nhập mã..." value={promoCode}
                                                onChange={e => setPromoCode(e.target.value)}
                                                style={{ flex: 1, padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-color)' }} />
                                            <button onClick={handleValidatePromo} className="btn-primary"
                                                style={{ padding: '8px 16px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 600 }}>Áp dụng</button>
                                        </div>
                                        {promoResult && <p style={{ margin: '8px 0 0', fontSize: '13px', color: '#10b981' }}>✅ {promoResult.message}</p>}
                                        {promoError && <p style={{ margin: '8px 0 0', fontSize: '13px', color: '#ef4444' }}>❌ {promoError}</p>}
                                    </div>
                                </div>
                                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', marginTop: '8px' }}>
                                    <button className="btn btn-primary btn-lg" onClick={handleReserve} disabled={reserving} style={{ flex: 2 }}>
                                        {reserving ? 'Đang xử lý...' : `Đặt vé ngay (${formatPrice(Math.max(0, getSelectedTotal() - (promoResult?.discountAmount || 0)))})`}
                                    </button>
                                    <button className="btn btn-lg" onClick={handleAddSelectedToCart} disabled={addingToCart}
                                        style={{ background: 'var(--card-bg)', border: '1px solid var(--border-color)', color: 'var(--text-primary)', flex: 1 }}>
                                        {addingToCart ? 'Đang thêm...' : `🛒 Thêm vào giỏ (${selectedSeats.length})`}
                                    </button>
                                </div>
                            </div>
                        )}
                    </>
                )}

                {/* Reviews Section */}
                <div style={{ marginTop: '40px' }}>
                    <h2>⭐ Đánh giá ({totalReviews})</h2>
                    {totalReviews > 0 && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '20px' }}>
                            <span style={{ fontSize: '32px', fontWeight: 'bold' }}>{avgRating}</span>
                            <span style={{ fontSize: '24px' }}>{'⭐'.repeat(Math.round(avgRating))}</span>
                        </div>
                    )}

                    {/* Submit Review Form */}
                    {user && (
                        <form onSubmit={handleSubmitReview} style={{
                            padding: '20px', background: 'var(--card-bg)', borderRadius: '12px',
                            border: '1px solid var(--border-color)', marginBottom: '20px'
                        }}>
                            <div style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
                                {[1, 2, 3, 4, 5].map(star => (
                                    <button key={star} type="button" onClick={() => setNewRating(star)}
                                        style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '24px', opacity: star <= newRating ? 1 : 0.3 }}>⭐</button>
                                ))}
                            </div>
                            <textarea placeholder="Viết nhận xét của bạn..." value={newComment} onChange={e => setNewComment(e.target.value)}
                                style={{
                                    width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-color)',
                                    background: 'var(--bg-primary)', color: 'var(--text-primary)', resize: 'vertical', minHeight: '80px', marginBottom: '12px'
                                }} />
                            <button type="submit" className="btn btn-primary">Gửi đánh giá</button>
                        </form>
                    )}

                    {/* Review List */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                        {reviews.map(r => (
                            <div key={r.id} style={{ padding: '16px', background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '6px' }}>
                                    <strong>{r.user?.fullName || r.user?.username || 'Ẩn danh'}</strong>
                                    <span style={{ color: 'var(--text-muted)', fontSize: '13px' }}>{new Date(r.createdAt).toLocaleDateString('vi-VN')}</span>
                                </div>
                                <div style={{ marginBottom: '6px' }}>{'⭐'.repeat(r.rating)}{'☆'.repeat(5 - r.rating)}</div>
                                {r.comment && <p style={{ margin: 0, color: 'var(--text-secondary)' }}>{r.comment}</p>}
                            </div>
                        ))}
                        {reviews.length === 0 && <p style={{ color: 'var(--text-muted)' }}>Chưa có đánh giá nào. Hãy là người đầu tiên!</p>}
                    </div>
                </div>
            </div>
        </div>
    );
}
