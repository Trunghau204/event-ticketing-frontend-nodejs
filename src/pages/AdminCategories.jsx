import { useState, useEffect } from 'react';
import { getCategories, createCategory, updateCategory, deleteCategory, getPromotions, createPromotion, deletePromotion } from '../api/axios';

export default function AdminCategories() {
    const [categories, setCategories] = useState([]);
    const [promotions, setPromotions] = useState([]);
    const [tab, setTab] = useState('categories');
    const [showForm, setShowForm] = useState(false);
    const [form, setForm] = useState({ name: '', description: '', icon: '' });
    const [promoForm, setPromoForm] = useState({
        code: '', description: '', discountType: 'PERCENTAGE', discountValue: '', minOrderValue: '',
        maxDiscount: '', startDate: '', endDate: '', usageLimit: ''
    });
    const [editingId, setEditingId] = useState(null);

    useEffect(() => { loadData(); }, []);

    const loadData = async () => {
        try {
            const [catRes, promoRes] = await Promise.all([getCategories(), getPromotions()]);
            setCategories(catRes.data);
            setPromotions(promoRes.data);
        } catch (err) { console.error(err); }
    };

    // CATEGORY HANDLERS
    const handleSaveCategory = async (e) => {
        e.preventDefault();
        try {
            if (editingId) await updateCategory(editingId, form);
            else await createCategory(form);
            setForm({ name: '', description: '', icon: '' });
            setEditingId(null);
            setShowForm(false);
            loadData();
        } catch (err) { alert(err.response?.data?.message || 'Lỗi'); }
    };
    const handleEditCategory = (cat) => { setForm({ name: cat.name, description: cat.description || '', icon: cat.icon || '' }); setEditingId(cat.id); setShowForm(true); setTab('categories'); };
    const handleDeleteCategory = async (id) => {
        if (!window.confirm('Xóa danh mục này?')) return;
        try { await deleteCategory(id); loadData(); } catch (err) { alert(err.response?.data?.message || 'Lỗi'); }
    };

    // PROMOTION HANDLERS
    const handleSavePromo = async (e) => {
        e.preventDefault();
        try {
            await createPromotion({ ...promoForm, discountValue: parseFloat(promoForm.discountValue), minOrderValue: parseFloat(promoForm.minOrderValue) || 0, maxDiscount: promoForm.maxDiscount ? parseFloat(promoForm.maxDiscount) : null, usageLimit: parseInt(promoForm.usageLimit) || 0 });
            setPromoForm({ code: '', description: '', discountType: 'PERCENTAGE', discountValue: '', minOrderValue: '', maxDiscount: '', startDate: '', endDate: '', usageLimit: '' });
            setShowForm(false);
            loadData();
        } catch (err) { alert(err.response?.data?.message || 'Lỗi'); }
    };
    const handleDeletePromo = async (id) => {
        if (!window.confirm('Xóa mã giảm giá?')) return;
        try { await deletePromotion(id); loadData(); } catch (err) { alert(err.response?.data?.message || 'Lỗi'); }
    };

    const sty = { input: { width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid var(--border-color)', background: 'var(--bg-primary)', color: 'var(--text-primary)', marginBottom: '12px' } };

    return (
        <div className="admin-page" style={{ maxWidth: '1000px', margin: '0 auto', padding: '30px 20px' }}>
            <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', borderBottom: '1px solid var(--border-color)', paddingBottom: '12px' }}>
                <button onClick={() => { setTab('categories'); setShowForm(false); }}
                    style={{ padding: '8px 20px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', background: tab === 'categories' ? 'var(--primary)' : 'var(--card-bg)', color: tab === 'categories' ? 'white' : 'var(--text-primary)' }}>
                    📁 Danh mục ({categories.length})
                </button>
                <button onClick={() => { setTab('promotions'); setShowForm(false); }}
                    style={{ padding: '8px 20px', borderRadius: '8px', border: 'none', cursor: 'pointer', fontWeight: 'bold', background: tab === 'promotions' ? 'var(--primary)' : 'var(--card-bg)', color: tab === 'promotions' ? 'white' : 'var(--text-primary)' }}>
                    🎟️ Mã giảm giá ({promotions.length})
                </button>
            </div>

            {/* CATEGORIES TAB */}
            {tab === 'categories' && (
                <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h2 style={{ margin: 0 }}>📁 Quản lý Danh mục</h2>
                        <button className="btn btn-primary" onClick={() => { setShowForm(!showForm); setEditingId(null); setForm({ name: '', description: '', icon: '' }); }}>
                            {showForm ? 'Đóng' : '+ Thêm danh mục'}
                        </button>
                    </div>
                    {showForm && (
                        <form onSubmit={handleSaveCategory} style={{ padding: '20px', background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '20px' }}>
                            <input style={sty.input} placeholder="Tên danh mục *" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
                            <input style={sty.input} placeholder="Mô tả" value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
                            <input style={sty.input} placeholder="Icon (emoji, ví dụ: 🎵)" value={form.icon} onChange={e => setForm({ ...form, icon: e.target.value })} />
                            <button type="submit" className="btn btn-primary">{editingId ? 'Cập nhật' : 'Tạo mới'}</button>
                        </form>
                    )}
                    <div style={{ display: 'grid', gap: '12px' }}>
                        {categories.map(cat => (
                            <div key={cat.id} style={{ display: 'flex', alignItems: 'center', gap: '16px', padding: '16px', background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)' }}>
                                <span style={{ fontSize: '32px' }}>{cat.icon || '📁'}</span>
                                <div style={{ flex: 1 }}>
                                    <h4 style={{ margin: '0 0 2px 0' }}>{cat.name}</h4>
                                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>{cat.description || '—'} · {cat.eventCount || 0} sự kiện</p>
                                </div>
                                <button onClick={() => handleEditCategory(cat)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px' }}>✏️</button>
                                <button onClick={() => handleDeleteCategory(cat.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '16px', color: '#ef4444' }}>🗑️</button>
                            </div>
                        ))}
                    </div>
                </>
            )}

            {/* PROMOTIONS TAB */}
            {tab === 'promotions' && (
                <>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                        <h2 style={{ margin: 0 }}>🎟️ Quản lý Mã giảm giá</h2>
                        <button className="btn btn-primary" onClick={() => setShowForm(!showForm)}>
                            {showForm ? 'Đóng' : '+ Thêm mã'}
                        </button>
                    </div>
                    {showForm && (
                        <form onSubmit={handleSavePromo} style={{ padding: '20px', background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', marginBottom: '20px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                            <input style={sty.input} placeholder="Mã (VD: CHAOHE2026) *" value={promoForm.code} onChange={e => setPromoForm({ ...promoForm, code: e.target.value })} required />
                            <select style={sty.input} value={promoForm.discountType} onChange={e => setPromoForm({ ...promoForm, discountType: e.target.value })}>
                                <option value="PERCENTAGE">Phần trăm (%)</option>
                                <option value="FIXED_AMOUNT">Số tiền cố định (VNĐ)</option>
                            </select>
                            <input style={sty.input} type="number" placeholder="Giá trị giảm *" value={promoForm.discountValue} onChange={e => setPromoForm({ ...promoForm, discountValue: e.target.value })} required />
                            <input style={sty.input} type="number" placeholder="Đơn tối thiểu" value={promoForm.minOrderValue} onChange={e => setPromoForm({ ...promoForm, minOrderValue: e.target.value })} />
                            <input style={sty.input} type="number" placeholder="Giảm tối đa" value={promoForm.maxDiscount} onChange={e => setPromoForm({ ...promoForm, maxDiscount: e.target.value })} />
                            <input style={sty.input} type="number" placeholder="Số lượt dùng (0=vô hạn)" value={promoForm.usageLimit} onChange={e => setPromoForm({ ...promoForm, usageLimit: e.target.value })} />
                            <input style={sty.input} type="date" placeholder="Ngày bắt đầu *" value={promoForm.startDate} onChange={e => setPromoForm({ ...promoForm, startDate: e.target.value })} required />
                            <input style={sty.input} type="date" placeholder="Ngày kết thúc *" value={promoForm.endDate} onChange={e => setPromoForm({ ...promoForm, endDate: e.target.value })} required />
                            <textarea style={{ ...sty.input, gridColumn: '1 / -1' }} placeholder="Mô tả" value={promoForm.description} onChange={e => setPromoForm({ ...promoForm, description: e.target.value })} />
                            <button type="submit" className="btn btn-primary" style={{ gridColumn: '1 / -1' }}>Tạo mã giảm giá</button>
                        </form>
                    )}
                    <div style={{ display: 'grid', gap: '12px' }}>
                        {promotions.map(p => (
                            <div key={p.id} style={{ padding: '16px', background: 'var(--card-bg)', borderRadius: '12px', border: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', gap: '16px' }}>
                                <div style={{ padding: '8px 16px', background: 'var(--primary)', color: 'white', borderRadius: '8px', fontWeight: 'bold', fontFamily: 'monospace', fontSize: '16px' }}>{p.code}</div>
                                <div style={{ flex: 1 }}>
                                    <p style={{ margin: '0 0 2px 0', fontWeight: '600' }}>
                                        {p.discountType === 'PERCENTAGE' ? `Giảm ${p.discountValue}%` : `Giảm ${new Intl.NumberFormat('vi-VN').format(p.discountValue)} VNĐ`}
                                        {p.maxDiscount ? ` (tối đa ${new Intl.NumberFormat('vi-VN').format(p.maxDiscount)} VNĐ)` : ''}
                                    </p>
                                    <p style={{ margin: 0, color: 'var(--text-muted)', fontSize: '13px' }}>
                                        {p.description || '—'} · Đã dùng: {p.usageCount}/{p.usageLimit || '∞'}
                                        {' · '}{new Date(p.startDate).toLocaleDateString('vi-VN')} → {new Date(p.endDate).toLocaleDateString('vi-VN')}
                                    </p>
                                </div>
                                <span style={{ padding: '4px 10px', borderRadius: '6px', fontSize: '12px', background: p.isActive ? '#10b981' : '#ef4444', color: 'white' }}>
                                    {p.isActive ? 'Active' : 'Inactive'}
                                </span>
                                <button onClick={() => handleDeletePromo(p.id)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', fontSize: '16px' }}>🗑️</button>
                            </div>
                        ))}
                    </div>
                </>
            )}
        </div>
    );
}
