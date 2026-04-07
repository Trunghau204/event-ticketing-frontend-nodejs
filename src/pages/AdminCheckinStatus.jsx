import { useState, useEffect } from 'react';
import { getEvents, getCheckinSeats } from '../api/axios';
import AdminLayout from '../components/AdminLayout';

export default function AdminCheckinStatus() {
    const [events, setEvents] = useState([]);
    const [selectedEventId, setSelectedEventId] = useState('');
    const [selectedSeat, setSelectedSeat] = useState(null);
    const [seats, setSeats] = useState([]);
    const [loading, setLoading] = useState(true);
    const [loadingSeats, setLoadingSeats] = useState(false);

    useEffect(() => { loadData(); }, []);
    useEffect(() => {
        if (selectedEventId) loadCheckinSeats(selectedEventId);
    }, [selectedEventId]);

    const loadData = async () => {
        try {
            const { data } = await getEvents();
            setEvents(data);
        } catch (err) { console.error(err); }
        finally { setLoading(false); }
    };

    const loadCheckinSeats = async (eventId) => {
        setLoadingSeats(true);
        try { const { data } = await getCheckinSeats(eventId); setSeats(data); }
        catch (err) { console.error(err); }
        finally { setLoadingSeats(false); }
    };

    const fmt = (v) => new Intl.NumberFormat('vi-VN').format(v);

    // Seat map
    const getRows = () => {
        const rows = {};
        seats.forEach(s => { if (!rows[s.rowLabel]) rows[s.rowLabel] = []; rows[s.rowLabel].push(s); });
        Object.values(rows).forEach(r => r.sort((a, b) => a.colNumber - b.colNumber));
        return rows;
    };
    const getSeatClass = (s) => {
        let c = 'seat';
        if (s.checkedIn) return c + ' seat-checkedin';
        if (s.status !== 'AVAILABLE') return c + ' seat-taken';
        return c + ` seat-${s.seatType?.toLowerCase() || 'standard'}`;
    };
    const checkinStats = () => {
        const taken = seats.filter(s => s.status !== 'AVAILABLE' || s.checkedIn);
        return { total: taken.length, checkedIn: seats.filter(s => s.checkedIn).length };
    };
    const selectedEvent = events.find(e => e.id === parseInt(selectedEventId));

    if (loading) return <AdminLayout><div className="loading">Đang tải...</div></AdminLayout>;

    return (
        <AdminLayout>
            <div className="dashboard-content">
                <div className="dashboard-header">
                    <div>
                        <h1>Trạng thái Check-in</h1>
                        <p className="dashboard-subtitle">Theo dõi sơ đồ ghế và tình trạng check-in trực tiếp</p>
                    </div>
                </div>

                {/* Check-in Seat Map */}
                <div className="dashboard-table-card">
                    <div className="event-selector">
                        <select value={selectedEventId} onChange={e => setSelectedEventId(e.target.value)}>
                            <option value="">-- Chọn sự kiện --</option>
                            {events.map(ev => (
                                <option key={ev.id} value={ev.id}>
                                    {ev.title} ({ev.availableSeats}/{ev.totalSeats} ghế trống)
                                </option>
                            ))}
                        </select>
                    </div>

                    {selectedEventId && !loadingSeats && seats.length > 0 && (
                        <>
                            <div className="checkin-event-info">
                                <div>
                                    <strong>{selectedEvent?.title}</strong>
                                    <span className="checkin-venue">{selectedEvent?.venueName}</span>
                                </div>
                                <div className="checkin-progress">
                                    <span className="checkin-count">
                                        {checkinStats().checkedIn} / {checkinStats().total} đã check-in
                                    </span>
                                    <div className="progress-bar">
                                        <div className="progress-fill" style={{
                                            width: checkinStats().total > 0
                                                ? `${(checkinStats().checkedIn / checkinStats().total) * 100}%` : '0%'
                                        }} />
                                    </div>
                                </div>
                            </div>

                            <div className="seat-legend">
                                <div className="legend-item"><div className="seat-mini seat-checkedin"></div><span>Đã check-in</span></div>
                                <div className="legend-item"><div className="seat-mini seat-taken"></div><span>Đã đặt</span></div>
                                <div className="legend-item"><div className="seat-mini seat-vip"></div><span>VIP</span></div>
                                <div className="legend-item"><div className="seat-mini seat-standard"></div><span>Standard</span></div>
                                <div className="legend-item"><div className="seat-mini seat-economy"></div><span>Economy</span></div>
                            </div>

                            <div className="seat-map-container">
                                <div className="stage"><div className="stage-inner">SÂN KHẤU / MÀN HÌNH</div></div>
                                <div className="seat-grid">
                                    {Object.keys(getRows()).sort().map(rowLabel => (
                                        <div key={rowLabel} className="seat-row">
                                            <span className="row-label">{rowLabel}</span>
                                            <div className="row-seats">
                                                {getRows()[rowLabel].map(seat => (
                                                    <div key={seat.id} className={getSeatClass(seat)}
                                                        onClick={() => setSelectedSeat(seat)}
                                                        title={`${seat.rowLabel}${seat.colNumber} — ${seat.seatType} — ${seat.checkedIn ? '✅ Đã check-in' : seat.status !== 'AVAILABLE' ? '🎫 Đã đặt' : '⬜ Trống'}`}>
                                                        {seat.colNumber}
                                                    </div>
                                                ))}
                                            </div>
                                            <span className="row-label">{rowLabel}</span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}

                    {selectedEventId && loadingSeats && (
                        <div className="loading" style={{ padding: '40px' }}>Đang tải dữ liệu ghế...</div>
                    )}
                    {!selectedEventId && (
                        <div className="empty-state">👆 Chọn sự kiện để xem trạng thái check-in</div>
                    )}
                </div>
            </div>

            {/* Seat Details Modal */}
            {selectedSeat && (
                <div className="modal-overlay" onClick={() => setSelectedSeat(null)} style={{ zIndex: 9999 }}>
                    <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: '450px', width: '100%', padding: '25px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px', borderBottom: '1px solid var(--border)', paddingBottom: '15px' }}>
                            <h3 style={{ margin: 0, color: 'var(--text)' }}>🪑 Ghế {selectedSeat.rowLabel}{selectedSeat.colNumber}</h3>
                            <button
                                onClick={() => setSelectedSeat(null)}
                                style={{ background: 'transparent', border: 'none', color: 'var(--text)', fontSize: '1.2rem', cursor: 'pointer' }}
                            >✕</button>
                        </div>

                        <div style={{ background: 'var(--surface)', padding: '15px', borderRadius: '8px', marginBottom: '20px', border: '1px solid var(--border)' }}>
                            <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Loại ghế:</span>
                                <strong>{selectedSeat.seatType}</strong>
                            </div>
                            <div style={{ marginBottom: '10px', display: 'flex', justifyContent: 'space-between' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Giá vé:</span>
                                <strong>{fmt(selectedSeat.price)} VNĐ</strong>
                            </div>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <span style={{ color: 'var(--text-secondary)' }}>Trạng thái:</span>
                                <span className={`badge ${selectedSeat.checkedIn ? 'bg-success' : selectedSeat.status !== 'AVAILABLE' ? 'bg-error' : 'bg-primary'}`}>
                                    {selectedSeat.checkedIn ? '✅ Đã check-in' : selectedSeat.status !== 'AVAILABLE' ? '🎟️ Đã đặt' : '⬜ Trống'}
                                </span>
                            </div>
                        </div>

                        {(selectedSeat.status !== 'AVAILABLE' || selectedSeat.checkedIn) && selectedSeat.bookedBy ? (
                            <div>
                                <h4 style={{ marginBottom: '15px', color: 'var(--text-secondary)', fontSize: '0.9rem', textTransform: 'uppercase', letterSpacing: '1px' }}>Thông tin người đặt</h4>
                                <div style={{ background: 'var(--surface)', padding: '15px', borderRadius: '8px', border: '1px solid var(--border)' }}>
                                    <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                        <span style={{ fontSize: '1.2rem' }}>👤</span>
                                        <div>
                                            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Họ Tên</div>
                                            <div style={{ fontWeight: 600 }}>{selectedSeat.bookedBy}</div>
                                        </div>
                                    </div>
                                    <div style={{ marginBottom: '12px', display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                        <span style={{ fontSize: '1.2rem' }}>📧</span>
                                        <div>
                                            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Email</div>
                                            <div>{selectedSeat.bookedEmail || '--'}</div>
                                        </div>
                                    </div>
                                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '10px' }}>
                                        <span style={{ fontSize: '1.2rem' }}>📱</span>
                                        <div>
                                            <div style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>Số điện thoại</div>
                                            <div>{selectedSeat.bookedPhone || '--'}</div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        ) : (selectedSeat.status !== 'AVAILABLE' || selectedSeat.checkedIn) ? (
                            <div className="alert alert-info">Chưa có thông tin người đặt</div>
                        ) : null}

                        <div style={{ marginTop: '25px', display: 'flex', justifyContent: 'flex-end' }}>
                            <button className="btn btn-outline" onClick={() => setSelectedSeat(null)}>Đóng</button>
                        </div>
                    </div>
                </div>
            )}
        </AdminLayout>
    );
}
