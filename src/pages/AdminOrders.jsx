import { useState, useEffect } from 'react';
import { getAdminOrders } from '../api/axios';
import AdminLayout from '../components/AdminLayout';

export default function AdminOrders() {
    const [orders, setOrders] = useState([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('ALL');

    useEffect(() => {
        loadOrders();
    }, []);

    const loadOrders = async () => {
        try {
            const { data } = await getAdminOrders();
            setOrders(data || []);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const filteredOrders = orders.filter(o => {
        const matchesSearch = searchTerm === '' || 
            (o.userName || '').toLowerCase().includes(searchTerm.toLowerCase()) || 
            (o.eventTitle || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
            (o.id.toString()).includes(searchTerm);
        const matchesStatus = statusFilter === 'ALL' || o.status === statusFilter;
        return matchesSearch && matchesStatus;
    });

    const fmt = (v) => new Intl.NumberFormat('vi-VN').format(v || 0);

    if (loading) return <AdminLayout><div className="loading">Đang tải...</div></AdminLayout>;

    return (
        <AdminLayout>
            <div className="dashboard-content">
                <div className="dashboard-header" style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                        <h1>Quản lý Đơn hàng</h1>
                        <p className="dashboard-subtitle">Danh sách toàn bộ các đơn hàng</p>
                    </div>
                    
                    <div style={{ display: 'flex', gap: '12px' }}>
                        <input 
                            type="text" 
                            placeholder="Tìm kiếm khách/sự kiện/mã..." 
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            style={{ padding: '10px 16px', borderRadius: '12px', border: '1px solid #e2e8f0', minWidth: '220px', outline: 'none' }}
                        />
                        <select 
                            value={statusFilter} 
                            onChange={(e) => setStatusFilter(e.target.value)}
                            style={{ padding: '10px 16px', borderRadius: '12px', border: '1px solid #e2e8f0', outline: 'none', background: '#fff', cursor: 'pointer' }}
                        >
                            <option value="ALL">Tất cả trạng thái</option>
                            <option value="PAID">Đã thanh toán / Paid</option>
                            <option value="PENDING">Chờ thanh toán / Pending</option>
                            <option value="CHECKED_IN">Đã Check-in</option>
                            <option value="CANCELLED">Đã hủy / Cancelled</option>
                            <option value="EXPIRED">Quá hạn / Expired</option>
                        </select>
                    </div>
                </div>

                <div className="dashboard-table-card">
                    <div className="table-responsive">
                        <table className="dashboard-table">
                            <thead>
                                <tr>
                                    <th>#</th>
                                    <th>Khách hàng</th>
                                    <th>Sự kiện</th>
                                    <th>Số ghế</th>
                                    <th>Tổng tiền</th>
                                    <th>Trạng thái</th>
                                    <th>Ngày tạo</th>
                                </tr>
                            </thead>
                            <tbody>
                                {filteredOrders.map(order => (
                                    <tr key={order.id || order.orderId}>
                                        <td className="td-id">#{order.id || order.orderId}</td>
                                        <td>{order.userName}</td>
                                        <td className="td-event">{order.eventTitle}</td>
                                        <td className="td-center">{order.seatCount}</td>
                                        <td className="td-amount">{fmt(order.amount)}đ</td>
                                        <td>
                                            <span className={`status-badge status-${order.status.toLowerCase()}`}>
                                                {order.status === 'PAID' ? '✅ Đã TT' :
                                                    order.status === 'CHECKED_IN' ? '🎫 Checked-in' :
                                                        order.status === 'PENDING' ? '⏳ Chờ TT' : order.status}
                                            </span>
                                        </td>
                                        <td className="td-date">{order.createdAt}</td>
                                    </tr>
                                ))}
                                {filteredOrders.length === 0 && (
                                    <tr>
                                        <td colSpan="7" className="td-center" style={{ padding: '30px', color: '#64748b' }}>
                                            Không tìm thấy đơn hàng nào phù hợp bộ lọc
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
