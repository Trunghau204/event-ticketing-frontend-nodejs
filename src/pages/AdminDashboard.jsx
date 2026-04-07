import { useState, useEffect, useMemo } from 'react';
import { getAdminStats, getCheckinSeats, getEvents } from '../api/axios';
import AdminLayout from '../components/AdminLayout';
import { Bar, Doughnut } from 'react-chartjs-2';
import {
    Chart as ChartJS,
    CategoryScale, LinearScale, BarElement,
    Title, Tooltip, Legend, ArcElement
} from 'chart.js';

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend, ArcElement);

export default function AdminDashboard() {
    const [stats, setStats] = useState(null);
    const [events, setEvents] = useState([]);
    const [selectedEventId, setSelectedEventId] = useState('');
    const [selectedSeat, setSelectedSeat] = useState(null);
    const [seats, setSeats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingSeats, setLoadingSeats] = useState(false);

    useEffect(() => { loadData(); }, []);
    const loadData = async () => {
        try {
            const { data } = await getAdminStats();
            setStats(data);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const fmt = (v) => new Intl.NumberFormat('vi-VN').format(v);

    // Bar chart: Revenue per event
    const barData = useMemo(() => {
        if (!stats?.revenueByEvent) return null;
        const labels = stats.revenueByEvent.map(e =>
            e.eventTitle.length > 20 ? e.eventTitle.substring(0, 18) + '...' : e.eventTitle
        );
        return {
            labels,
            datasets: [{
                label: 'Doanh thu (VNĐ)',
                data: stats.revenueByEvent.map(e => e.revenue),
                backgroundColor: [
                    'rgba(139,92,246,0.7)', 'rgba(59,130,246,0.7)',
                    'rgba(245,158,11,0.7)', 'rgba(16,185,129,0.7)',
                    'rgba(239,68,68,0.7)'
                ],
                borderColor: [
                    '#8b5cf6', '#3b82f6', '#f59e0b', '#10b981', '#ef4444'
                ],
                borderWidth: 2,
                borderRadius: 8,
            }]
        };
    }, [stats]);

    // Doughnut chart: Tickets distribution
    const doughnutData = useMemo(() => {
        if (!stats?.revenueByEvent) return null;
        return {
            labels: stats.revenueByEvent.map(e =>
                e.eventTitle.length > 15 ? e.eventTitle.substring(0, 13) + '...' : e.eventTitle
            ),
            datasets: [{
                data: stats.revenueByEvent.map(e => e.ticketsSold),
                backgroundColor: [
                    '#8b5cf6', '#3b82f6', '#f59e0b', '#10b981', '#ef4444'
                ],
                borderColor: 'transparent',
                hoverOffset: 8,
            }]
        };
    }, [stats]);

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: {
                backgroundColor: 'rgba(15,23,42,0.9)',
                titleColor: '#e2e8f0',
                bodyColor: '#e2e8f0',
                borderColor: 'rgba(255,255,255,0.1)',
                borderWidth: 1,
                padding: 12,
                cornerRadius: 8,
                callbacks: {
                    label: (ctx) => ` ${fmt(ctx.raw)} VNĐ`
                }
            }
        },
        scales: {
            x: {
                ticks: { color: '#94a3b8', font: { size: 11 } },
                grid: { color: 'rgba(255,255,255,0.04)' }
            },
            y: {
                ticks: { color: '#94a3b8', callback: v => fmt(v), font: { size: 11 } },
                grid: { color: 'rgba(255,255,255,0.04)' }
            }
        }
    };

    const doughnutOptions = {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '65%',
        plugins: {
            legend: {
                position: 'bottom',
                labels: { color: '#94a3b8', padding: 16, usePointStyle: true, pointStyleWidth: 10 }
            },
            tooltip: {
                backgroundColor: 'rgba(15,23,42,0.9)',
                titleColor: '#e2e8f0',
                bodyColor: '#e2e8f0',
                callbacks: {
                    label: (ctx) => ` ${ctx.label}: ${ctx.raw} vé`
                }
            }
        }
    };

    if (loading) return <AdminLayout><div className="loading">Đang tải...</div></AdminLayout>;

    return (
        <AdminLayout>
            <div className="dashboard-content">
                {/* Header */}
                <div className="dashboard-header">
                    <div>
                        <h1>Dashboard</h1>
                        <p className="dashboard-subtitle">Tổng quan hệ thống bán vé</p>
                    </div>
                </div>

                {/* Stats Cards */}
                {stats && (
                    <div className="dashboard-stats">
                        <div className="stat-card stat-events">
                            <div className="stat-icon">🎪</div>
                            <div className="stat-info">
                                <span className="stat-value">{stats.totalEvents}</span>
                                <span className="stat-label">Sự kiện</span>
                            </div>
                        </div>
                        <div className="stat-card stat-orders">
                            <div className="stat-icon">🎫</div>
                            <div className="stat-info">
                                <span className="stat-value">{stats.totalTicketsSold}</span>
                                <span className="stat-label">Vé đã bán</span>
                            </div>
                        </div>
                        <div className="stat-card stat-revenue">
                            <div className="stat-icon">💰</div>
                            <div className="stat-info">
                                <span className="stat-value">{fmt(stats.totalRevenue)}đ</span>
                                <span className="stat-label">Doanh thu</span>
                            </div>
                        </div>
                        <div className="stat-card stat-checkin">
                            <div className="stat-icon">✅</div>
                            <div className="stat-info">
                                <span className="stat-value">{stats.totalCheckedIn}</span>
                                <span className="stat-label">Đã Check-in</span>
                            </div>
                        </div>
                    </div>
                )}

                {/* Charts Row */}
                <div className="dashboard-charts">
                    <div className="chart-card chart-main">
                        <div className="chart-header">
                            <h3>📈 Doanh thu theo sự kiện</h3>
                        </div>
                        <div className="chart-body">
                            {barData && <Bar data={barData} options={chartOptions} />}
                        </div>
                    </div>
                    <div className="chart-card chart-side">
                        <div className="chart-header">
                            <h3>🎯 Phân bổ vé bán</h3>
                        </div>
                        <div className="chart-body">
                            {doughnutData && <Doughnut data={doughnutData} options={doughnutOptions} />}
                        </div>
                    </div>
                </div>
            </div>
        </AdminLayout>
    );
}
