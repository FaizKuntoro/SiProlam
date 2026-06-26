import { useEffect, useMemo, useState } from 'react';
import { createTodo, deleteTodo, fetchTodos, fetchGold } from '../utils/api';
import './Todos.css';

const formatIDR = (value) => Number(value || 0).toLocaleString('id-ID');
const formatPrice = (value) => `Rp ${formatIDR(Math.round(Number(value) || 0))}`;

export default function Todos(){
  const [todos, setTodos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [jenisEmas, setJenisEmas] = useState('');
  const [tglTransaksi, setTglTransaksi] = useState(new Date().toISOString().split('T')[0]);
  const [gramOption, setGramOption] = useState('1');
  const [gram, setGram] = useState('1');
  const [aksi, setAksi] = useState('Beli');
  const [totalHarga, setTotalHarga] = useState('');

  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [alertInfo, setAlertInfo] = useState(null);
  const [detailModal, setDetailModal] = useState(null);

  useEffect(() => {
    fetchTodos()
      .then(setTodos)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const parseTodo = (todo) => {
    let parsed = { jenis: '-', tgl: '-', gram: 0, aksi: '-', totalHarga: 0 };
    if (todo.title && todo.title.includes('||')) {
      const parts = todo.title.split('||');
      if (parts.length >= 5) {
        parsed = {
          jenis: parts[0],
          tgl: parts[1],
          gram: parseFloat(parts[2]) || 0,
          aksi: parts[3],
          totalHarga: parseFloat(parts[4]) || 0
        };
      }
    }
    return { ...todo, ...parsed };
  };

  const parsedTodos = useMemo(() => {
    return todos
      .map(parseTodo)
      .filter(t => t.jenis !== '-')
      .sort((a, b) => new Date(b.tgl) - new Date(a.tgl));
  }, [todos]);

  const trackerStats = useMemo(() => {
    const totalGram = parsedTodos.reduce((sum, todo) => sum + Number(todo.gram || 0), 0);
    const totalValue = parsedTodos.reduce((sum, todo) => sum + Number(todo.totalHarga || 0), 0);
    const buyCount = parsedTodos.filter(todo => todo.aksi === 'Beli').length;
    const sellCount = parsedTodos.filter(todo => todo.aksi === 'Jual').length;
    const avgPrice = totalGram > 0 ? totalValue / totalGram : 0;

    return {
      totalGram,
      totalValue,
      buyCount,
      sellCount,
      avgPrice,
      latestDate: parsedTodos[0]?.tgl || '-'
    };
  }, [parsedTodos]);

  const evaluateTransaction = async ({ currentAction, currentGram, currentTotal }) => {
    let xauusdPrice = 2350;
    try {
      const goldData = await fetchGold();
      if (goldData && goldData.price) xauusdPrice = goldData.price;
    } catch(err) {
      console.log('Gagal fetch XAUUSD, menggunakan fallback.');
    }

    const IDR_RATE = 15450;
    const TROY_OUNCE = 31.1034768;
    const worldPricePerGramIDR = (xauusdPrice / TROY_OUNCE) * IDR_RATE;
    const myPricePerGram = parseFloat(currentTotal) / parseFloat(currentGram);
    const diff = myPricePerGram - worldPricePerGramIDR;
    const diffPct = Math.abs((diff / worldPricePerGramIDR) * 100).toFixed(2);

    let isGood = false;
    let infoMsg = '';

    if (currentAction === 'Beli') {
      if (myPricePerGram < worldPricePerGramIDR) {
        isGood = true;
        infoMsg = `Anda membeli ${diffPct}% lebih murah dari harga emas dunia saat ini (${formatPrice(worldPricePerGramIDR)}/gr).`;
      } else {
        infoMsg = `Anda membeli ${diffPct}% lebih mahal dari patokan dunia (${formatPrice(worldPricePerGramIDR)}/gr).`;
      }
    } else if (myPricePerGram > worldPricePerGramIDR) {
      isGood = true;
      infoMsg = `Anda menjual ${diffPct}% lebih tinggi dari harga emas dunia saat ini (${formatPrice(worldPricePerGramIDR)}/gr).`;
    } else {
      infoMsg = `Anda menjual ${diffPct}% lebih rendah dari patokan dunia (${formatPrice(worldPricePerGramIDR)}/gr).`;
    }

    return { diffPct, isGood, infoMsg, myPricePerGram, worldPricePerGramIDR };
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!jenisEmas || !tglTransaksi || !gram || !totalHarga) return;

    setSaving(true);
    setAlertInfo(null);
    try {
      const evaluation = await evaluateTransaction({
        currentAction: aksi,
        currentGram: gram,
        currentTotal: totalHarga
      });

      setAlertInfo({ text: evaluation.infoMsg, type: evaluation.isGood ? 'success' : 'warning' });

      const title = `${jenisEmas.trim()}||${tglTransaksi}||${gram}||${aksi}||${totalHarga}`;
      const created = await createTodo({ title });
      setTodos((prev) => [...prev, created]);

      setJenisEmas('');
      setGramOption('1');
      setGram('1');
      setTotalHarga('');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRowClick = async (todo) => {
    setDetailModal({ todo, evaluating: true, diffPct: 0, isGood: false, worldPricePerGramIDR: 0, myPricePerGram: 0 });
    try {
      const evaluation = await evaluateTransaction({
        currentAction: todo.aksi,
        currentGram: todo.gram,
        currentTotal: todo.totalHarga
      });

      let statusMsg = '';
      if (todo.aksi === 'Beli') {
        statusMsg = evaluation.isGood ? 'FLOATING PROFIT (Beli Murah)' : 'FLOATING LOSS (Beli Mahal)';
      } else {
        statusMsg = evaluation.isGood ? 'BRILLIANT SELL (Jual Tinggi)' : 'POOR SELL (Jual Murah)';
      }

      setDetailModal({ todo, evaluating: false, statusMsg, ...evaluation });
    } catch(err) {
      setDetailModal(null);
    }
  };

  const handleDelete = async (todo) => {
    const confirmDelete = window.confirm('Hapus log transaksi ini?');
    if (!confirmDelete) return;
    setDeletingId(todo.id);
    try {
      await deleteTodo(todo.id);
      setTodos((prev) => prev.filter((t) => t.id !== todo.id));
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="tracker-page">
      <header className="tracker-hero">
        <div>
          <p className="tracker-eyebrow">Portfolio log</p>
          <h1>Gold Transaction Tracker</h1>
          <p>Catat transaksi emas, bandingkan harga per gram, dan evaluasi cepat terhadap spot XAU/USD.</p>
        </div>
        <div className="tracker-hero-card" aria-label={`${parsedTodos.length} logged transactions`}>
          <span>Logged</span>
          <strong>{parsedTodos.length}</strong>
          <small>transactions</small>
        </div>
      </header>

      <section className="tracker-stats" aria-label="Transaction summary">
        <div className="tracker-stat">
          <span>Total Gram</span>
          <strong>{trackerStats.totalGram.toLocaleString('id-ID')} gr</strong>
          <small>All logged assets</small>
        </div>
        <div className="tracker-stat">
          <span>Total Value</span>
          <strong>{formatPrice(trackerStats.totalValue)}</strong>
          <small>{trackerStats.buyCount} buy / {trackerStats.sellCount} sell</small>
        </div>
        <div className="tracker-stat">
          <span>Avg / Gram</span>
          <strong>{formatPrice(trackerStats.avgPrice)}</strong>
          <small>Latest: {trackerStats.latestDate}</small>
        </div>
      </section>

      {alertInfo && (
        <div className={`tracker-alert alert-${alertInfo.type}`}>
          <strong>{alertInfo.type === 'success' ? 'Good trade' : 'Price note'}</strong>
          <span>{alertInfo.text}</span>
        </div>
      )}

      {error && (
        <div className="tracker-alert alert-error">
          <strong>Error</strong>
          <span>{error}</span>
        </div>
      )}

      <section className="tracker-card">
        <div className="tracker-section-head">
          <div>
            <h2>Create Transaction</h2>
            <p>Harga akan dicek real-time terhadap spot XAU/USD.</p>
          </div>
          <span className="live-chip">Live check</span>
        </div>

        <form className="tracker-form" onSubmit={handleSubmit}>
          <label className="tracker-field tracker-field-symbol">
            <span>Symbol</span>
            <input
              placeholder="e.g. Antam LM"
              value={jenisEmas}
              onChange={e => setJenisEmas(e.target.value)}
              required
            />
          </label>

          <label className="tracker-field">
            <span>Date</span>
            <input
              type="date"
              value={tglTransaksi}
              onChange={e => setTglTransaksi(e.target.value)}
              required
            />
          </label>

          <label className="tracker-field">
            <span>Gram</span>
            <div className="tracker-input-row">
              <select
                value={gramOption}
                onChange={e => {
                  setGramOption(e.target.value);
                  if (e.target.value !== 'custom') setGram(e.target.value);
                }}
              >
                <option value="0.5">0.5 gr</option>
                <option value="1">1 gr</option>
                <option value="2">2 gr</option>
                <option value="3">3 gr</option>
                <option value="5">5 gr</option>
                <option value="10">10 gr</option>
                <option value="25">25 gr</option>
                <option value="50">50 gr</option>
                <option value="100">100 gr</option>
                <option value="custom">Custom</option>
              </select>
              {gramOption === 'custom' && (
                <input
                  type="number"
                  min="0.1"
                  step="0.1"
                  placeholder="Gram"
                  value={gram}
                  onChange={e => setGram(e.target.value)}
                  required
                />
              )}
            </div>
          </label>

          <label className="tracker-field">
            <span>Type</span>
            <select value={aksi} onChange={e => setAksi(e.target.value)}>
              <option value="Beli">Buy</option>
              <option value="Jual">Sell</option>
            </select>
          </label>

          <label className="tracker-field tracker-field-price">
            <span>Total IDR</span>
            <input
              type="number"
              min="1"
              placeholder="e.g. 1250000"
              value={totalHarga}
              onChange={e => setTotalHarga(e.target.value)}
              required
            />
          </label>

          <button className="tracker-submit" type="submit" disabled={saving}>
            {saving ? 'Saving...' : 'Add Transaction'}
          </button>
        </form>
      </section>

      <section className="tracker-card">
        <div className="tracker-section-head">
          <div>
            <h2>Transaction History</h2>
            <p>Klik baris transaksi untuk melihat evaluasi harga.</p>
          </div>
        </div>

        {loading ? (
          <div className="tracker-empty">Loading history...</div>
        ) : parsedTodos.length === 0 ? (
          <div className="tracker-empty">No transactions logged yet.</div>
        ) : (
          <div className="tracker-table-wrap">
            <table className="gold-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Symbol</th>
                  <th>Type</th>
                  <th className="right-align">Gram</th>
                  <th className="right-align">Total Price</th>
                  <th className="right-align">Price / Gram</th>
                  <th className="center-align">Action</th>
                </tr>
              </thead>
              <tbody>
                {parsedTodos.map((todo) => (
                  <tr key={todo.id} onClick={() => handleRowClick(todo)} title="Klik untuk lihat evaluasi harga">
                    <td>{todo.tgl}</td>
                    <td><strong>{todo.jenis.toUpperCase()}</strong></td>
                    <td>
                      <span className={`badge badge-${todo.aksi.toLowerCase()}`}>
                        {todo.aksi}
                      </span>
                    </td>
                    <td className="right-align">{todo.gram} gr</td>
                    <td className="right-align">{formatPrice(todo.totalHarga)}</td>
                    <td className="right-align">{formatPrice(todo.totalHarga / todo.gram)}</td>
                    <td className="center-align">
                      <button
                        onClick={(e) => { e.stopPropagation(); handleDelete(todo); }}
                        disabled={deletingId === todo.id}
                        className="btn-delete"
                      >
                        {deletingId === todo.id ? 'Deleting...' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {detailModal && (
        <div className="modal-overlay" onClick={() => setDetailModal(null)}>
          <div className="modal-content tracker-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <p className="tracker-eyebrow">Live comparison</p>
                <h2>Trade Evaluation</h2>
              </div>
              <button className="modal-close" onClick={() => setDetailModal(null)} aria-label="Close evaluation">&times;</button>
            </div>

            {detailModal.evaluating ? (
              <div className="tracker-empty">Fetching live XAU/USD data...</div>
            ) : (
              <div className="evaluation-list">
                <div>
                  <span>Asset</span>
                  <strong>{detailModal.todo.jenis.toUpperCase()} ({detailModal.todo.gram} gr)</strong>
                </div>
                <div>
                  <span>Action</span>
                  <span className={`badge badge-${detailModal.todo.aksi.toLowerCase()}`}>{detailModal.todo.aksi}</span>
                </div>
                <div className="tracker-divider"></div>
                <div>
                  <span>Your Price / gram</span>
                  <strong>{formatPrice(detailModal.myPricePerGram)}</strong>
                </div>
                <div>
                  <span>Live World Price / gram</span>
                  <strong>{formatPrice(detailModal.worldPricePerGramIDR)}</strong>
                </div>
                <div className={`evaluation-result ${detailModal.isGood ? 'is-good' : 'is-warning'}`}>
                  <strong>{detailModal.statusMsg}</strong>
                  <span>Selisih deviasi sekitar {detailModal.diffPct}% dari patokan dunia masa kini.</span>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
