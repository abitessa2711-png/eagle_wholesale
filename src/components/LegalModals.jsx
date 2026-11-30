import React from 'react'
import { X, ShieldCheck, FileText } from 'lucide-react'

export const LegalModal = ({ type, onClose }) => {
  if (!type) return null

  const isTerms = type === 'terms'

  return (
    <div className="modal-overlay" onClick={e => e.target === e.currentTarget && onClose()} style={{ zIndex: 100000 }}>
      <div className="modal-content" style={{ maxWidth: '640px', padding: '24px 28px', background: '#FFFFFF' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid var(--border)', paddingBottom: 12, marginBottom: 16 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {isTerms ? <FileText size={20} color="var(--brand-blue)" /> : <ShieldCheck size={20} color="var(--success)" />}
            <h3 style={{ fontSize: '16px', fontWeight: 700, margin: 0, color: 'var(--slate-900)' }}>
              {isTerms ? 'வணிக விதிமுறைகள் (Terms of Service)' : 'தனியுரிமைக் கொள்கை (Privacy Policy)'}
            </h3>
          </div>
          <button className="btn btn-ghost" onClick={onClose} style={{ height: '32px', padding: '0 8px' }}>
            <X size={16} />
          </button>
        </div>

        <div style={{ fontSize: '13px', color: 'var(--slate-700)', lineHeight: '1.6', maxHeight: '60vh', overflowY: 'auto', paddingRight: '6px' }}>
          {isTerms ? (
            <>
              <p style={{ marginBottom: 10 }}>
                <strong>ஈகிள் சில்வர்ஸ் மொத்த நகை வணிக அமைப்பு (Eagle Silvers Wholesale ERP):</strong>
              </p>
              <ol style={{ paddingLeft: 20, marginBottom: 14 }}>
                <li style={{ marginBottom: 6 }}>
                  <strong>எஸ்டிமேட் கணக்கீடுகள் (Estimates):</strong> இத்தளத்தில் உருவாக்கப்படும் அனைத்து எஸ்டிமேட் ரசீதுகளும் மொத்த நகை மற்றும் கச்சா வரவு/செலவு கணக்கீட்டுப் பயன்பாட்டிற்கு மட்டுமே உரியவை.
                </li>
                <li style={{ marginBottom: 6 }}>
                  <strong>எடை &amp; டச் துல்லியம்:</strong> வாடிக்கையாளர் வழங்கும் கச்சா வெள்ளியின் நிகர எடை மற்றும் டச் (Purity %) பரிசோதிக்கப்பட்ட பிறகே இறுதி பியூர் பேலன்ஸ் உறுதி செய்யப்படும்.
                </li>
                <li style={{ marginBottom: 6 }}>
                  <strong>கூலி விகிதம் (M.C):</strong> ஒப்பந்த அடிப்படையில் உறுதிசெய்யப்பட்ட ₹10/g அல்லது குறிப்பிட்ட விகிதப்படியே கூலி கணக்கிடப்படுகிறது.
                </li>
                <li style={{ marginBottom: 6 }}>
                  <strong>அங்கீகரிக்கப்பட்ட பயன்பாடு:</strong> நிர்வாகக் கடவுச்சொல் மற்றும் அங்கீகரிக்கப்பட்ட பயனர்கள் மட்டுமே நேரடி இருப்பு அல்லது விற்பனை பதிவுகளை மாற்ற அனுமதிக்கப்படுவர்.
                </li>
              </ol>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-500)', borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                Eagle Silvers, 8 - வடக்கு ரத வீதி, சிவகாசி. தொலைபேசி: +91 81480 03454.
              </div>
            </>
          ) : (
            <>
              <p style={{ marginBottom: 10 }}>
                <strong>வணிகத் தரவு பாதுகாப்பு &amp; தனியுரிமை:</strong>
              </p>
              <ul style={{ paddingLeft: 20, marginBottom: 14 }}>
                <li style={{ marginBottom: 6 }}>
                  <strong>வாடிக்கையாளர் தகவல்:</strong> உள்ளீடு செய்யப்படும் வாடிக்கையாளர் பெயர், தொலைபேசி எண் மற்றும் பில் பதிவுகள் வணிக பயன்பாட்டிற்கு மட்டுமே பாதுகாக்கப்படுகின்றன; மூன்றாம் நபருடன் பகிரப்படாது.
                </li>
                <li style={{ marginBottom: 6 }}>
                  <strong>டேட்டா என்கிரிப்ஷன்:</strong> அனைத்து சரக்கு மற்றும் விற்பனை தரவுகளும் Supabase SSL குறியாக்கத்துடன் மேகக்கணியில் (Cloud Database) பாதுகாப்பாக சேமிக்கப்படுகின்றன.
                </li>
                <li style={{ marginBottom: 6 }}>
                  <strong>அங்கீகாரம்:</strong> நிர்வாக அனுமதியின்றி எந்தவொரு ஸ்டாக்கோ அல்லது விற்பனை வரலாறோ தானாக நீக்கப்படவோ மாற்றப்படவோ இயலாது.
                </li>
              </ul>
              <div style={{ fontSize: '11.5px', color: 'var(--slate-500)', borderTop: '1px solid var(--border)', paddingTop: 10 }}>
                கடைசி புதுப்பிப்பு: நவம்பர் 2026. ஈகிள் சில்வர்ஸ், சிவகாசி.
              </div>
            </>
          )}
        </div>

        <div style={{ marginTop: 16, textAlign: 'right', borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <button className="btn btn-primary" onClick={onClose}>
            சரி (Close)
          </button>
        </div>
      </div>
    </div>
  )
}
