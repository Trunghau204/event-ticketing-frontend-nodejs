import { useState, useEffect } from 'react';
import { getPromotions, createPromotion, updatePromotion, deletePromotion } from '../api/axios';
import AdminLayout from '../components/AdminLayout';

export default function AdminPromotions() {
    const [promotions, setPromotions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);
    const [editId, setEditId] = useState(null);
    const [error, setError] = useState('');

    const [form, setForm] = useState({
        code: '',
        description: '',
        discountType: 'PERCENTAGE',
        discountValue: '',
        minOrderValue: '',
        maxDiscount: '',
        startDate: '',
        endDate: '',
        usageLimit: ''
    });

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            const { data } = await getPromotions();
            setPromotions(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const resetForm = () => {
        setForm({
            code: '', description: '', discountType: 'PERCENTAGE',
            discountValue: '', minOrderValue: '', maxDiscount: '',
            startDate: '', endDate: '', usageLimit: ''
        });
        setEditId(null);
        setError('');
    };

    const handleEdit = (p) => {
        const formatDt = (dt) => dt ? new Date(dt).toISOString().slice(0, 16) : '';
        setForm({
            code: p.code,
            description: p.description || '',
            discountType: p.discountType,
            discountValue: p.discountValue || '',
            minOrderValue: p.minOrderValue || '',
            maxDiscount: p.maxDiscount || '',
            startDate: formatDt(p.startDate),
            endDate: formatDt(p.endDate),
            usageLimit: p.usageLimit || ''
        });
        setEditId(p.id);
        setShowForm(true);
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        const payload = { ...form };
        payload.discountValue = parseFloat(payload.discountValue);
        payload.minOrderValue = payload.minOrderValue ? parseFloat(payload.minOrderValue) : null;
        payload.maxDiscount = payload.maxDiscount ? parseFloat(payload.maxDiscount) : null;
        payload.usageLimit = payload.usageLimit ? parseInt(payload.usageLimit) : null;

        if (payload.discountType === 'PERCENTAGE' && payload.discountValue > 100) {
            setError('Giảm giá phần trăm không được vượt quá 100%');
            return;
        }

        try {
            if (editId) {
                await updatePromotion(editId, payload);
            } else {
                await createPromotion(payload);
            }
            setShowForm(false);
            resetForm();
            loadData();
        } catch (err) {
            setError(err.response?.data?.error || err.response?.data?.message || 'Lỗi khi lưu mã giảm giá');
        }
    };

    const handleDelete = async (id) => {
        if (!window.confirm('Bạn có chắc muốn xóa mã giảm giá này?')) return;
        try {
            await deletePromotion(id);
            loadData();
        } catch (err) {
            alert('Lỗi xóa: ' + (err.response?.data?.error || err.message));
        }
    };

    const formatPrice = (v) => v ? new Intl.NumberFormat('vi-VN').format(v) + 'đ' : '-';
    const formatDate = (d) => new Date(d).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });

    if (loading) return <AdminLayout><div className="loading">Đang tải...</div></AdminLayout>;

    return (
        <AdminLayout>
            <div className="admin-page">
                <div className="admin-header">
                    <h1>🎟️ Quản lý Mã giảm giá</h1>
                    <button className="btn btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
                        + Thêm Mã mới
                    </button>
                </div>

                {showForm && (
                    <div className="modal-overlay" onClick={() => setShowForm(false)}>
                        <div className="modal modal-lg" onClick={e => e.stopPropagation()}>
                            <h2>{editId ? 'Sửa Mã' : 'Thêm Mã Mới'}</h2>
                            {error && <div className="alert alert-error">{error}</div>}
                            <form onSubmit={handleSubmit}>
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Mã code (Viết hoa, không dấu)*</label>
                                        <input type="text" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase().replace(/\s/g,'') })} required placeholder="VD: SUMMER10" />
                                    </div>
                                    <div className="form-group">
                                        <label>Giới hạn sử dụng (Số lượt)</label>
                                        <input type="number" value={form.usageLimit} onChange={e => setForm({ ...form, usageLimit: e.target.value })} min="1" placeholder="Không giới hạn nếu để trống" />
                                    </div>
                                </div>
                                <div className="form-group">
                                    <label>Mô tả hiển thị</label>
                                    <input type="text" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} placeholder="VD: Giảm 10% cho đơn từ 200k" />
                                </div>
                                
                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Loại giảm giá</label>
                                        <select value={form.discountType} onChange={e => setForm({ ...form, discountType: e.target.value })}>
                                            <option value="PERCENTAGE">Phần trăm (%)</option>
                                            <option value="FIXED_AMOUNT">Số tiền cố định (VNĐ)</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label>Mức giảm *</label>
                                        <input type="number" value={form.discountValue} onChange={e => setForm({ ...form, discountValue: e.target.value })} required min="1" placeholder={form.discountType === 'PERCENTAGE' ? "10" : "50000"} />
                                    </div>
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Giá trị đơn tối thiểu (VNĐ)</label>
                                        <input type="number" value={form.minOrderValue} onChange={e => setForm({ ...form, minOrderValue: e.target.value })} min="0" placeholder="0" />
                                    </div>
                                    <div className="form-group">
                                        <label>Giảm tối đa (VNĐ) - Dành cho loại %</label>
                                        <input type="number" value={form.maxDiscount} onChange={e => setForm({ ...form, maxDiscount: e.target.value })} min="0" disabled={form.discountType !== 'PERCENTAGE'} placeholder="VD: 100000" />
                                    </div>
                                </div>

                                <div className="form-row">
                                    <div className="form-group">
                                        <label>Ngày bắt đầu *</label>
                                        <input type="datetime-local" value={form.startDate} onChange={e => setForm({ ...form, startDate: e.target.value })} required />
                                    </div>
                                    <div className="form-group">
                                        <label>Ngày kết thúc *</label>
                                        <input type="datetime-local" value={form.endDate} onChange={e => setForm({ ...form, endDate: e.target.value })} required />
                                    </div>
                                </div>

                                <div className="form-actions">
                                    <button type="button" className="btn btn-outline" onClick={() => setShowForm(false)}>Hủy</button>
                                    <button type="submit" className="btn btn-primary">{editId ? 'Cập nhật' : 'Tạo mã'}</button>
                                </div>
                            </form>
                        </div>
                    </div>
                )}

                <div className="admin-table-container">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Code</th>
                                <th>Giảm giá</th>
                                <th>Đơn tối thiểu</th>
                                <th>Hiệu lực</th>
                                <th>Lượt SD</th>
                                <th>Trạng thái</th>
                                <th>Thao tác</th>
                            </tr>
                        </thead>
                        <tbody>
                            {promotions.map(p => {
                                const isActive = new Date(p.startDate) <= new Date() && new Date(p.endDate) >= new Date();
                                const isExpired = new Date(p.endDate) < new Date();
                                return (
                                <tr key={p.id}>
                                    <td><strong>{p.code}</strong></td>
                                    <td>{p.discountType === 'PERCENTAGE' ? `${p.discountValue}% (Tối đa: ${formatPrice(p.maxDiscount)})` : formatPrice(p.discountValue)}</td>
                                    <td>{formatPrice(p.minOrderValue)}</td>
                                    <td>
                                        <div style={{fontSize: '0.85rem'}}>{formatDate(p.startDate)} -</div>
                                        <div style={{fontSize: '0.85rem'}}>{formatDate(p.endDate)}</div>
                                    </td>
                                    <td>{p.usageCount} / {p.usageLimit || '∞'}</td>
                                    <td>
                                        {isExpired ? <span className="status-badge status-cancelled">Hết hạn</span> :
                                         isActive ? <span className="status-badge status-paid">Đang chạy</span> :
                                         <span className="status-badge status-pending">Chưa b.đầu</span>}
                                    </td>
                                    <td>
                                        <div className="table-actions">
                                            <button className="btn btn-sm btn-outline" onClick={() => handleEdit(p)}>✏️ Sửa</button>
                                            <button className="btn btn-sm btn-danger" onClick={() => handleDelete(p.id)}>🗑️ Xóa</button>
                                        </div>
                                    </td>
                                </tr>
                            )})}
                        </tbody>
                    </table>
                    {promotions.length === 0 && <div className="empty-state">Chưa có mã giảm giá nào</div>}
                </div>
            </div>
        </AdminLayout>
    );
}
