import { AssessmentResult, VaultRecord, UserProfile } from '../types.ts';

/**
 * Clinical-style PDF Report Export
 * CDS-Safe: Non-Diagnostic, Clinical Decision Support
 */

export const generateClinicalReport = (record: VaultRecord): string => {
  const { assessment, profileSnapshot, id, timestamp, explainabilityTraceId } = record;
  const now = new Date(timestamp);
  const uidHash = record.uid.slice(0, 8).toUpperCase();

  // HTML template for report
  const html = `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Skin Performance Assessment Report</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
      line-height: 1.6;
      color: #1a1a1a;
      background: #fff;
    }
    .page { 
      width: 21cm; 
      height: 29.7cm; 
      margin: 0 auto; 
      padding: 2cm;
      background: white;
      color: #000;
    }
    .header {
      border-bottom: 3px solid #003d7a;
      padding-bottom: 1.5cm;
      margin-bottom: 1.5cm;
      text-align: center;
    }
    .header h1 {
      font-size: 24px;
      color: #003d7a;
      font-weight: 700;
      margin-bottom: 0.3cm;
    }
    .header-meta {
      font-size: 10px;
      color: #666;
      font-weight: 600;
      letter-spacing: 1px;
      text-transform: uppercase;
      margin-bottom: 0.5cm;
    }
    .cds-badge {
      display: inline-block;
      background: #fff3cd;
      border: 1px solid #ffc107;
      color: #856404;
      padding: 0.5cm 1cm;
      border-radius: 3px;
      font-size: 11px;
      font-weight: 700;
      margin: 0.5cm 0;
    }
    .section {
      margin-bottom: 1.5cm;
      page-break-inside: avoid;
    }
    .section-title {
      font-size: 14px;
      font-weight: 700;
      color: #003d7a;
      border-bottom: 2px solid #e0e0e0;
      padding-bottom: 0.3cm;
      margin-bottom: 0.5cm;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .metadata-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 1cm;
      margin-bottom: 1cm;
    }
    .metadata-item {
      font-size: 11px;
      padding: 0.4cm;
      background: #f5f5f5;
      border-left: 3px solid #003d7a;
    }
    .metadata-item .label {
      font-weight: 700;
      color: #003d7a;
      text-transform: uppercase;
      font-size: 9px;
      letter-spacing: 0.5px;
      margin-bottom: 0.2cm;
    }
    .metadata-item .value {
      font-family: 'Courier New', monospace;
      font-size: 11px;
      color: #1a1a1a;
    }
    
    table {
      width: 100%;
      border-collapse: collapse;
      margin-bottom: 1cm;
      font-size: 11px;
    }
    th {
      background: #f5f5f5;
      border: 1px solid #ddd;
      padding: 0.4cm;
      font-weight: 700;
      text-align: left;
      text-transform: uppercase;
      font-size: 9px;
      letter-spacing: 0.5px;
    }
    td {
      border: 1px solid #e0e0e0;
      padding: 0.4cm;
    }
    tr:nth-child(even) {
      background: #fafafa;
    }
    .score-optimal { color: #27ae60; font-weight: 700; }
    .score-monitor { color: #f39c12; font-weight: 700; }
    .score-critical { color: #e74c3c; font-weight: 700; }
    
    .profile-section {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.8cm;
      margin-bottom: 1cm;
    }
    .profile-item {
      font-size: 10px;
      padding: 0.4cm;
      border: 1px solid #e0e0e0;
    }
    .profile-item .label {
      font-weight: 700;
      color: #666;
      text-transform: uppercase;
      font-size: 8px;
      margin-bottom: 0.2cm;
    }
    .profile-item .value {
      font-size: 11px;
      color: #1a1a1a;
    }
    
    .zone-table td, .zone-table th {
      padding: 0.5cm;
    }
    
    .disclaimer {
      background: #fff3cd;
      border: 1px solid #ffc107;
      border-left: 4px solid #ff9800;
      padding: 0.8cm;
      font-size: 10px;
      line-height: 1.5;
      color: #333;
      margin-top: 1.5cm;
      page-break-inside: avoid;
    }
    
    .disclaimer-title {
      font-weight: 700;
      color: #856404;
      margin-bottom: 0.3cm;
      text-transform: uppercase;
      font-size: 9px;
      letter-spacing: 0.5px;
    }
    
    .footer {
      margin-top: 1.5cm;
      padding-top: 0.5cm;
      border-top: 1px solid #ddd;
      font-size: 9px;
      color: #666;
      text-align: center;
    }
    
    .severity-legend {
      display: flex;
      gap: 1cm;
      font-size: 10px;
      margin: 0.8cm 0;
      flex-wrap: wrap;
    }
    .legend-item {
      display: flex;
      align-items: center;
      gap: 0.3cm;
    }
    .legend-color {
      display: inline-block;
      width: 0.5cm;
      height: 0.5cm;
      border-radius: 2px;
    }
  </style>
</head>
<body>
  <div class="page">
    <!-- HEADER -->
    <div class="header">
      <div class="header-meta">Clinical Skin Performance Assessment Report</div>
      <h1>SKINOPS v10.3</h1>
      <div class="cds-badge">CLINICAL DECISION SUPPORT — NON DIAGNOSTIC</div>
      <div style="margin-top: 0.5cm; font-size: 10px; color: #666;">
        Report ID: ${id} | Date: ${now.toLocaleDateString()} ${now.toLocaleTimeString()}
      </div>
    </div>

    <!-- REPORT METADATA -->
    <div class="section">
      <div class="section-title">Report Information</div>
      <div class="metadata-grid">
        <div class="metadata-item">
          <div class="label">Assessment ID</div>
          <div class="value">${record.assessmentId.slice(0, 12)}</div>
        </div>
        <div class="metadata-item">
          <div class="label">System Version</div>
          <div class="value">SKINOPS_CDS_v10.3</div>
        </div>
        <div class="metadata-item">
          <div class="label">Confidence Score</div>
          <div class="value">${assessment.confidenceScore}%</div>
        </div>
        <div class="metadata-item">
          <div class="label">Overall Assessment</div>
          <div class="value">${assessment.overallScore}%</div>
        </div>
      </div>
    </div>

    <!-- SUBJECT PROFILE -->
    <div class="section">
      <div class="section-title">Subject Profile Snapshot</div>
      <div class="profile-section">
        <div class="profile-item">
          <div class="label">Age</div>
          <div class="value">${profileSnapshot.age} years</div>
        </div>
        <div class="profile-item">
          <div class="label">Skin Type</div>
          <div class="value">${profileSnapshot.skinType}</div>
        </div>
        <div class="profile-item">
          <div class="label">Environment</div>
          <div class="value">${profileSnapshot.environment}</div>
        </div>
        <div class="profile-item">
          <div class="label">Sleep Avg</div>
          <div class="value">${profileSnapshot.sleepAvg}h /night</div>
        </div>
        <div class="profile-item">
          <div class="label">Stress Level</div>
          <div class="value">${profileSnapshot.stressLevel}</div>
        </div>
        <div class="profile-item">
          <div class="label">Sensitivity</div>
          <div class="value">${profileSnapshot.sensitivityFlag ? 'Yes' : 'No'}</div>
        </div>
      </div>
    </div>

    <!-- DERMAL ZONE ASSESSMENT -->
    <div class="section">
      <div class="section-title">Dermal Zone Signal Analysis</div>
      <table class="zone-table">
        <thead>
          <tr>
            <th>Zone</th>
            <th>Status</th>
            <th>Score</th>
            <th>Clinical Notes</th>
          </tr>
        </thead>
        <tbody>
          ${assessment.zones.map(z => `
            <tr>
              <td><strong>${z.name}</strong></td>
              <td>${
                z.status === 'Optimal' 
                  ? '<span class="score-optimal">OPTIMAL</span>'
                  : z.status === 'Monitor'
                  ? '<span class="score-monitor">MONITOR</span>'
                  : '<span class="score-critical">CRITICAL</span>'
              }</td>
              <td>${z.value}/100</td>
              <td>${z.notes}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
      <div class="severity-legend">
        <div class="legend-item"><div class="legend-color" style="background: #27ae60;"></div>Optimal</div>
        <div class="legend-item"><div class="legend-color" style="background: #f39c12;"></div>Monitor</div>
        <div class="legend-item"><div class="legend-color" style="background: #e74c3c;"></div>Critical</div>
      </div>
    </div>

    <!-- RULE TRIGGERS -->
    ${assessment.trace ? `
    <div class="section">
      <div class="section-title">Rule Engine Triggers</div>
      <table>
        <thead>
          <tr>
            <th>Rule ID</th>
            <th>Factor</th>
            <th>Weight</th>
          </tr>
        </thead>
        <tbody>
          ${Object.entries(assessment.trace.contributingFactors || {}).map(([rule, weight]) => `
            <tr>
              <td>${rule}</td>
              <td>CDS_SIGNAL_${rule.toUpperCase()}</td>
              <td>${(weight * 100).toFixed(1)}%</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
    ` : ''}

    <!-- ROUTINE PROTOCOL -->
    <div class="section">
      <div class="section-title">Recommended Daily Protocol</div>
      <table>
        <thead>
          <tr>
            <th>Time</th>
            <th>Category</th>
            <th>Product Type</th>
            <th>Rationale</th>
          </tr>
        </thead>
        <tbody>
          ${assessment.routine.slice(0, 8).map(step => `
            <tr>
              <td><strong>${step.time}</strong></td>
              <td>${step.category}</td>
              <td>${step.productType}</td>
              <td style="font-size: 10px;">${step.rationale.substring(0, 100)}...</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <!-- SAFETY FLAGS -->
    ${assessment.safetyFlags && assessment.safetyFlags.length > 0 ? `
    <div class="section">
      <div class="section-title">Safety Alerts & Flags</div>
      ${assessment.safetyFlags.map(flag => `
        <div style="background: #ffe6e6; border-left: 4px solid #e74c3c; padding: 0.5cm; margin-bottom: 0.5cm; font-size: 11px;">
          <strong>${flag.condition}</strong><br>
          ${flag.uiMessage}
        </div>
      `).join('')}
    </div>
    ` : ''}

    <!-- PERFORMANCE INTERPRETATION -->
    <div class="section">
      <div class="section-title">Clinical Pattern Summary (CDS Only)</div>
      <div style="background: #f9f9f9; border-left: 3px solid #003d7a; padding: 0.6cm; font-size: 11px; line-height: 1.6;">
        <p><strong>Pattern Analysis:</strong></p>
        <ul style="margin-left: 0.5cm; margin-top: 0.3cm;">
          <li>Signal stability: ${assessment.confidenceScore > 80 ? 'HIGH' : 'MODERATE'}</li>
          <li>${assessment.zones.filter(z => z.status === 'Critical').length > 0 ? 'Zone stress indicators present' : 'Zone integrity nominal'}</li>
          <li>${assessment.recoveryMode ? 'Recovery protocol engaged' : 'Standard optimization pathway'}</li>
          <li>Recommendation strength: ${assessment.confidenceScore}% confidence basis</li>
        </ul>
      </div>
    </div>

    <!-- DISCLAIMER -->
    <div class="disclaimer">
      <div class="disclaimer-title">⚠️ Clinical Decision Support Disclaimer</div>
      <p style="margin-bottom: 0.3cm;">
        <strong>This assessment is a Clinical Decision Support (CDS) output, NOT a medical diagnosis.</strong>
      </p>
      <ul style="margin-left: 0.5cm; font-size: 10px; line-height: 1.5;">
        <li><strong>Use:</strong> Provides analytical support for discussion with dermatology professionals</li>
        <li><strong>Not:</strong> A substitute for professional medical evaluation</li>
        <li><strong>Action:</strong> Consult a dermatologist for diagnosis and treatment planning</li>
        <li><strong>Liability:</strong> System operator assumes responsibility for medical decisions</li>
      </ul>
      <p style="margin-top: 0.3cm; font-style: italic;">
        For critical safety alerts or persistent concerns, seek immediate professional clinical review.
      </p>
    </div>

    <!-- FOOTER -->
    <div class="footer">
      <div style="margin-bottom: 0.2cm;">SKINOPS Clinical Decision Support System v10.3</div>
      <div>Report generated: ${now.toISOString()} | Trace ID: ${explainabilityTraceId}</div>
    </div>
  </div>
</body>
</html>
  `.trim();

  return html;
};

export const downloadReportPDF = (record: VaultRecord) => {
  const html = generateClinicalReport(record);
  
  // Create blob from HTML
  const blob = new Blob([html], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  
  // Trigger print-to-PDF dialog
  const iframe = document.createElement('iframe');
  iframe.style.display = 'none';
  iframe.src = url;
  
  document.body.appendChild(iframe);
  
  iframe.onload = () => {
    iframe.contentWindow?.print();
    // Clean up after print
    setTimeout(() => {
      document.body.removeChild(iframe);
      URL.revokeObjectURL(url);
    }, 1000);
  };
};

export const generateReportHTML = (record: VaultRecord): string => {
  return generateClinicalReport(record);
};
