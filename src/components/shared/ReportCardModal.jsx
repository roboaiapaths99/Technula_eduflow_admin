import React, { useState, useEffect } from 'react';
import { X, Printer, Download, ExternalLink, AlertCircle } from 'lucide-react';
import { api } from '../../api';

export default function ReportCardModal({ studentId, studentName, examId, onClose }) {
  const effectiveExamId = examId || 'latest';
  const [htmlContent, setHtmlContent] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    api.fetchReportCardHtml(studentId, effectiveExamId)
      .then((html) => {
        if (active) setHtmlContent(html);
      })
      .catch((err) => {
        if (active) setError(err.message || 'Unable to load student card.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [studentId, effectiveExamId]);

  const handleOpenFullScreen = () => {
    if (!htmlContent) return;
    const win = window.open('', '_blank');
    if (win) {
      win.document.open();
      win.document.write(htmlContent);
      win.document.close();
    }
  };

  const handleDownload = () => {
    if (!htmlContent) return;
    const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(studentName || 'student').replace(/\s+/g, '_')}_card.html`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      background: 'rgba(10, 37, 64, 0.65)',
      backdropFilter: 'blur(6px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000,
      padding: '20px',
    }}>
      <div className="tech-card" style={{
        width: '95%',
        maxWidth: '900px',
        height: '92vh',
        background: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
      }}>
        {/* Modal Top Bar */}
        <div style={{
          padding: '16px 24px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          background: '#ffffff',
        }}>
          <div>
            <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>
              Official Student Card & Report
            </h3>
            <p style={{ fontSize: '12px', color: 'var(--text-secondary)', margin: '2px 0 0 0' }}>
              Student: <strong>{studentName}</strong>
            </p>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <button
              type="button"
              onClick={handleOpenFullScreen}
              disabled={!htmlContent}
              className="btn-secondary"
              style={{ fontSize: '12px', padding: '6px 12px', gap: '6px' }}
            >
              <ExternalLink size={14} /> Full Screen
            </button>
            <button
              type="button"
              onClick={handleDownload}
              disabled={!htmlContent}
              className="btn-secondary"
              style={{ fontSize: '12px', padding: '6px 12px', gap: '6px' }}
            >
              <Download size={14} /> Download
            </button>
            <button
              type="button"
              disabled={!htmlContent}
              onClick={() => {
                const iframe = document.getElementById('report-frame');
                if (iframe) iframe.contentWindow.print();
              }}
              className="btn-primary"
              style={{ fontSize: '12px', padding: '6px 14px', gap: '6px' }}
            >
              <Printer size={14} /> Print / Save PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              className="btn-secondary"
              style={{ padding: '6px', borderRadius: '8px' }}
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Embedded Report Frame */}
        <div style={{ flex: 1, background: '#f8fafc', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          {loading ? (
            <div style={{ color: 'var(--text-secondary)', fontSize: '14px', fontWeight: 600 }}>
              Generating formatted student card...
            </div>
          ) : error ? (
            <div style={{ maxWidth: '460px', padding: '24px', background: '#fef2f2', border: '1px solid #fecaca', borderRadius: '12px', color: '#b91c1c', textAlign: 'center' }}>
              <AlertCircle size={28} style={{ margin: '0 auto 8px' }} />
              <div style={{ fontWeight: 700, marginBottom: '4px' }}>Unable to Load Student Card</div>
              <div style={{ fontSize: '13px' }}>{error}</div>
            </div>
          ) : (
            <iframe
              id="report-frame"
              srcDoc={htmlContent}
              title="Student Report Card"
              style={{
                width: '100%',
                height: '100%',
                border: 'none',
                background: '#ffffff',
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
