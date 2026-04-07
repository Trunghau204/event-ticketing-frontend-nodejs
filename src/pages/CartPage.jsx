import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getCart, removeFromCart, clearCart, checkoutCart, validatePromoCode } from '../api/axios';

export default function CartPage() {
    const navigate = useNavigate();
    const [cart, setCart] = useState(null);
    const [loading, setLoading] = useState(true);
    const [checkingOut, setCheckingOut] = useState(false);
    const [promoCode, setPromoCode] = useState('');
    const [promoResult, setPromoResult] = useState(null);
    const [promoError, setPromoError] = useState('');
    const [error, setError] = useState('');

    useEffect(() => { loadCart(); }, []);

    const loadCart = async () => {
        try {
            const { data } = await getCart();
            setCart(data);
        } catch (err) {
            setError('Không thể tải giỏ hàng');
        } finally { setLoading(false); }
    };

    const handleRemove = async (itemId) => {
        try {
            await removeFromCart(itemId);
            loadCart();
        } catch (err) {
            setError(err.response?.data?.message || 'Lỗi xóa item');
        }
    };

    const handleClear = async () => {
        if (!window.confirm('Xóa toàn bộ giỏ hàng?')) return;
        try {
            await clearCart();
            loadCart();
            setPromoResult(null);
        } catch (err) {
            setError(err.response?.data?.message || 'Lỗi xóa giỏ hàng');
        }
    };

    const handleValidatePromo = async () => {
        setPromoError('');
        setPromoResult(null);
        if (!promoCode.trim()) return;
        try {
            const { data } = await validatePromoCode({ code: promoCode, orderTotal: cart?.totalAmount || 0 });
            setPromoResult(data);
        } catch (err) {
            setPromoError(err.response?.data?.message || 'Mã không hợp lệ');
        }
    };

    const handleCheckout = async () => {
        setCheckingOut(true);
        setError('');
        try {
            const codeToUse = promoCode.trim() ? promoCode.trim() : (promoResult?.code || null);
            const { data } = await checkoutCart({ promotionCode: codeToUse });
            alert('Đặt vé thành công! Bạn sẽ được chuyển đến trang đơn hàng.');
            navigate('/orders');
        } catch (err) {
            setError(err.response?.data?.message || 'Checkout thất bại!');
            loadCart();
        } finally { setCheckingOut(false); }
    };

    const formatPrice = (p) => new Intl.NumberFormat('vi-VN').format(p) + ' VNĐ';

    if (loading) return <div className="loading">Đang tải giỏ hàng...</div>;

    const items = cart?.items || [];
    const discountAmount = promoResult?.discountAmount || 0;
    const finalTotal = Math.max(0, (cart?.totalAmount || 0) - discountAmount);

    return (
        <div className="cart-page" style={{ maxWidth: '900px', margin: '0 auto', padding: '30px 20px' }}>
            <h1 style={{ marginBottom: '24px' }}>🛒 Giỏ hàng ({items.length} ghế)</h1>

            {error && <div className="alert alert-error">{error}</div>}

            {items.length === 0 ? (
                <div className="empty-state" style={{ textAlign: 'center', padding: '60px 20px' }}>
                    <p style={{ fontSize: '48px', marginBottom: '16px' }}>🛒</p>
                    <p style={{ fontSize: '18px', color: 'var(--text-muted)' }}>Giỏ hàng trống</p>
                    <Link to="/" className="btn btn-primary" style={{ marginTop: '20px', display: 'inline-block' }}>Khám phá sự kiện</Link>
                </div>
            ) : (
                <>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '24px' }}>
                        {items.map(item => (
                            <div key={item.id} style={{
                                display: 'flex', alignItems: 'center', gap: '16px', padding: '16px',
                                background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)'
                            }}>
                                <div style={{ flex: 1 }}>
                                    <h4 style={{ margin: '0 0 4px 0' }}>{item.event?.title || 'Sự kiện'}</h4>
                                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '14px' }}>
                                        Ghế: <strong>{item.eventSeat?.seat?.rowLabel}{item.eventSeat?.seat?.colNumber}</strong>
                                        {' · '}{item.eventSeat?.seat?.seatType}
                                        {' · '}{formatPrice(item.eventSeat?.price || 0)}
                                    </p>
                                </div>
                                <button onClick={() => handleRemove(item.id)}
                                    style={{ background: 'none', border: 'none', color: '#ef4444', cursor: 'pointer', fontSize: '18px' }}
                                    title="Xóa">✕</button>
                            </div>
                        ))}
                    </div>

                    {/* Promo Code */}
                    <div style={{
                        padding: '20px', background: 'var(--card-bg)', borderRadius: '12px',
                        border: '1px solid var(--border-color)', marginBottom: '24px'
                    }}>
                        <h3 style={{ margin: '0 0 12px 0' }}>🎟️ Mã giảm giá</h3>
                        <div style={{ display: 'flex', gap: '10px' }}>
                            <input type="text" placeholder="Nhập mã giảm giá..." value={promoCode}
                                onChange={e => setPromoCode(e.target.value)}
                                style={{
                                    flex: 1, padding: '10px 16px', borderRadius: '8px',
                                    border: '1px solid var(--border-color)', background: 'var(--bg-primary)', color: 'var(--text-primary)'
                                }} />
                            <button onClick={handleValidatePromo} className="btn btn-primary"
                                style={{ padding: '10px 20px', whiteSpace: 'nowrap' }}>Áp dụng</button>
                        </div>
                        {promoResult && <p style={{ margin: '8px 0 0', color: '#10b981' }}>✅ {promoResult.message}</p>}
                        {promoError && <p style={{ margin: '8px 0 0', color: '#ef4444' }}>❌ {promoError}</p>}
                    </div>

                    {/* Summary */}
                    <div style={{
                        padding: '24px', background: 'linear-gradient(135deg, var(--card-bg), var(--bg-secondary))',
                        borderRadius: '16px', border: '1px solid var(--border-color)'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                            <span>Tạm tính ({items.length} ghế):</span>
                            <span>{formatPrice(cart?.totalAmount || 0)}</span>
                        </div>
                        {discountAmount > 0 && (
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', color: '#10b981' }}>
                                <span>Giảm giá ({promoResult?.code}):</span>
                                <span>-{formatPrice(discountAmount)}</span>
                            </div>
                        )}
                        <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '12px 0' }} />
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '20px', fontWeight: 'bold' }}>
                            <span>Tổng cộng:</span>
                            <span style={{ color: 'var(--primary)' }}>{formatPrice(finalTotal)}</span>
                        </div>
                        <div style={{ display: 'flex', gap: '12px', marginTop: '20px' }}>
                            <button onClick={handleClear}
                                style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid var(--border-color)', background: 'transparent', color: 'var(--text-secondary)', cursor: 'pointer' }}>
                                Xóa giỏ hàng
                            </button>
                            <button onClick={handleCheckout} disabled={checkingOut}
                                className="btn btn-primary" style={{ flex: 2, padding: '12px', fontSize: '16px' }}>
                                {checkingOut ? 'Đang xử lý...' : `Thanh toán (${formatPrice(finalTotal)})`}
                            </button>
                        </div>
                        <p style={{ margin: '12px 0 0', color: 'var(--text-muted)', fontSize: '13px', textAlign: 'center' }}>
                            ⚠️ Ghế chỉ được khóa khi bạn bấm "Thanh toán". Người khác vẫn có thể mua trước bạn.
                        </p>
                    </div>
                </>
            )}
        </div>
    );
}
