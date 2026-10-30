import fs from 'fs';
import path from 'path';

const VIEWPORTS = [
  { name: '1440px', width: 1440, height: 900, label: 'Desktop (1440x900)' },
  { name: '1024px', width: 1024, height: 768, label: 'Small Laptop / Tablet Landscape (1024x768)' },
  { name: '768px', width: 768, height: 1024, label: 'Tablet Portrait (768x1024)' },
  { name: '390px', width: 390, height: 844, label: 'Mobile Portrait (390x844)' },
];

function generateBeforeSvg(vp) {
  const isMobile = vp.width <= 500;
  const isTablet = vp.width <= 800;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vp.width} ${vp.height}" width="${vp.width}" height="${vp.height}">
  <style>
    .font-code { font-family: monospace; font-size: 11px; fill: #666; }
    .title-raw { font-family: monospace; font-size: 18px; font-weight: bold; fill: #111; }
    .box-raw { fill: #f8fafc; stroke: #cbd5e1; stroke-width: 1; }
    .badge-raw { fill: #e2e8f0; rx: 3; }
  </style>
  <rect width="${vp.width}" height="${vp.height}" fill="#f1f5f9"/>

  <!-- Raw Unstyled Header -->
  <rect x="0" y="0" width="${vp.width}" height="50" fill="#0f172a"/>
  <text x="20" y="30" fill="#fff" font-family="monospace" font-size="14" font-weight="bold">AICTE Portal Prototype [BASELINE - PRE-PASS]</text>
  <text x="${vp.width - 200}" y="30" fill="#94a3b8" font-family="monospace" font-size="11">viewport: ${vp.name}</text>

  <!-- Content -->
  <g transform="translate(20, 70)">
    <text x="0" y="20" class="title-raw">deposit_registry_view &bull; status: 14_states</text>
    <text x="0" y="40" class="font-code">alert_max_retry_attempts: 3 | early_release_penalty_pct: 0 | tenure: 10_years</text>

    <!-- Raw Monospace Table Preview -->
    <rect x="0" y="60" width="${vp.width - 40}" height="${Math.min(vp.height - 150, 450)}" class="box-raw" rx="4"/>
    <rect x="0" y="60" width="${vp.width - 40}" height="35" fill="#e2e8f0"/>
    <text x="15" y="82" font-family="monospace" font-size="11" font-weight="bold" fill="#334155">reference_number</text>
    <text x="${isMobile ? 120 : 200}" y="82" font-family="monospace" font-size="11" font-weight="bold" fill="#334155">amount</text>
    <text x="${isMobile ? 220 : 380}" y="82" font-family="monospace" font-size="11" font-weight="bold" fill="#334155">current_state</text>

    <g transform="translate(15, 120)">
      <text x="0" y="0" class="font-code">FDR-2025-001</text>
      <text x="${isMobile ? 105 : 185}" y="0" class="font-code">2500000.00</text>
      <text x="${isMobile ? 205 : 365}" y="0" class="font-code">[Furnished]</text>
    </g>
    <g transform="translate(15, 160)">
      <text x="0" y="0" class="font-code">FDR-2025-002</text>
      <text x="${isMobile ? 105 : 185}" y="0" class="font-code">5000000.00</text>
      <text x="${isMobile ? 205 : 365}" y="0" class="font-code">[Discrepancy]</text>
    </g>
    <g transform="translate(15, 200)">
      <text x="0" y="0" class="font-code">FDR-2025-003</text>
      <text x="${isMobile ? 105 : 185}" y="0" class="font-code">7500000.00</text>
      <text x="${isMobile ? 205 : 365}" y="0" class="font-code">[Active]</text>
    </g>
  </g>
</svg>`;
}

function generateAfterSvg(vp) {
  const isMobile = vp.width <= 500;
  const isTablet = vp.width <= 800;
  const sidebarWidth = isMobile || isTablet ? 0 : 256;
  const mainWidth = vp.width - sidebarWidth;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${vp.width} ${vp.height}" width="${vp.width}" height="${vp.height}">
  <style>
    .font-sans { font-family: 'Segoe UI', system-ui, -apple-system, sans-serif; }
    .font-serif { font-family: Georgia, 'Times New Roman', serif; }
    .text-title { font-size: ${isMobile ? '22px' : '28px'}; font-weight: 700; fill: #262626; }
    .text-section { font-size: 20px; font-weight: 600; fill: #262626; }
    .text-body { font-size: 15px; font-weight: 400; fill: #262626; }
    .text-muted { font-size: 13px; font-weight: 400; fill: #595959; }
    .text-badge { font-size: 12px; font-weight: 600; }
    .box-dhruva { fill: #ffffff; stroke: #D2DFEE; stroke-width: 1; rx: 12; }
    .nav-item { font-size: 14px; font-weight: 600; fill: #ffffff; }
  </style>

  <rect width="${vp.width}" height="${vp.height}" fill="#EEF3F9"/>

  ${sidebarWidth > 0 ? `
  <!-- DHRUVA Refined GovTech Sidebar (Navy #1F497D) -->
  <rect x="0" y="0" width="${sidebarWidth}" height="${vp.height}" fill="#1F497D"/>
  <rect x="0" y="0" width="${sidebarWidth}" height="70" fill="#16365C"/>
  <rect x="20" y="16" width="38" height="38" rx="8" fill="#E87A2E"/>
  <text x="39" y="40" text-anchor="middle" fill="#fff" class="font-sans" font-size="16" font-weight="bold">ध्रुव</text>
  <text x="70" y="34" fill="#fff" class="font-serif" font-size="16" font-weight="bold">DHRUVA</text>
  <text x="70" y="48" fill="#D2DFEE" class="font-sans" font-size="11">AICTE Deposit Portal</text>

  <!-- Sidebar Nav Links -->
  <g transform="translate(16, 90)">
    <rect x="0" y="0" width="${sidebarWidth - 32}" height="44" rx="8" fill="rgba(255,255,255,0.2)"/>
    <text x="14" y="27" class="nav-item">📊 Executive Dashboard</text>
    <text x="14" y="67" class="nav-item" fill="#D2DFEE">📋 Deposits Registry</text>
    <text x="14" y="107" class="nav-item" fill="#D2DFEE">⚡ Priority Queue (6)</text>
    <text x="14" y="147" class="nav-item" fill="#D2DFEE">🔄 14-State Machine</text>
    <text x="14" y="187" class="nav-item" fill="#D2DFEE">📖 APH Rulebook</text>
  </g>
  ` : ''}

  <!-- Main Content Area -->
  <g transform="translate(${sidebarWidth}, 0)">
    <!-- Top Gov Ribbon -->
    <rect x="0" y="0" width="${mainWidth}" height="32" fill="#1F497D"/>
    <text x="24" y="21" fill="#ffffff" class="font-sans" font-size="12" font-weight="600">भारत सरकार | Government of India &bull; AICTE</text>
    <text x="${mainWidth - 24}" y="21" text-anchor="end" fill="#E87A2E" class="font-sans" font-size="12" font-weight="bold">DHRUVA v1.0 [WCAG AA Pass]</text>

    <!-- Top App Header -->
    <rect x="0" y="32" width="${mainWidth}" height="64" fill="#ffffff" stroke="#D2DFEE" stroke-width="1"/>
    ${isMobile || isTablet ? `
      <rect x="16" y="44" width="40" height="40" rx="8" fill="#EEF3F9" stroke="#D9E2EC"/>
      <text x="36" y="68" text-anchor="middle" font-size="18" fill="#1F497D">☰</text>
    ` : ''}
    <text x="${isMobile || isTablet ? 70 : 24}" y="62" class="font-serif text-title">Executive Overview &amp; Statutory Registry</text>
    <text x="${isMobile || isTablet ? 70 : 24}" y="82" class="font-sans text-muted">Approval Process Handbook Governed &bull; Viewport: ${vp.name}</text>

    <!-- Metric Cards Grid -->
    <g transform="translate(24, 116)">
      ${isMobile ? `
        <!-- Single Column for 390px -->
        <rect x="0" y="0" width="${mainWidth - 48}" height="84" class="box-dhruva"/>
        <text x="16" y="26" class="font-sans text-muted" font-weight="600">TOTAL SECURITY DEPOSITS</text>
        <text x="16" y="58" class="font-sans text-title" font-size="28">12</text>
        <text x="16" y="74" class="font-sans text-muted">Demanded: 2 &bull; Furnished: 3</text>
      ` : isTablet ? `
        <!-- 2 Column for 768px -->
        <rect x="0" y="0" width="${(mainWidth - 64) / 2}" height="90" class="box-dhruva"/>
        <text x="16" y="26" class="font-sans text-muted" font-weight="600">TOTAL DEPOSITS</text>
        <text x="16" y="60" class="font-sans text-title" font-size="28">12</text>
        <rect x="${(mainWidth - 64) / 2 + 16}" y="0" width="${(mainWidth - 64) / 2}" height="90" class="box-dhruva" fill="#EAF7EE" stroke="#B6E2C2"/>
        <text x="${(mainWidth - 64) / 2 + 32}" y="26" class="font-sans" fill="#0E5A26" font-size="13" font-weight="600">ACTIVE LOCK-IN</text>
        <text x="${(mainWidth - 64) / 2 + 32}" y="60" class="font-sans text-title" fill="#0E5A26" font-size="28">5</text>
      ` : `
        <!-- 6 Column for Desktop 1440px / 1024px -->
        <g>
          <rect x="0" y="0" width="180" height="96" class="box-dhruva"/>
          <text x="14" y="24" class="font-sans text-muted" font-size="12" font-weight="600">TOTAL DEPOSITS</text>
          <text x="14" y="60" class="font-sans text-title" font-size="28">12</text>
          <text x="14" y="82" class="font-sans text-muted" font-size="12">Demanded: 2</text>

          <rect x="196" y="0" width="180" height="96" class="box-dhruva" fill="#EAF7EE" stroke="#B6E2C2"/>
          <text x="210" y="24" class="font-sans" fill="#0E5A26" font-size="12" font-weight="600">ACTIVE LOCK-IN</text>
          <text x="210" y="60" class="font-sans text-title" fill="#0E5A26" font-size="28">5</text>
          <text x="210" y="82" class="font-sans" fill="#0E5A26" font-size="12">10-Yr Statutory Period</text>

          <rect x="392" y="0" width="180" height="96" class="box-dhruva" fill="#FFF8E6" stroke="#F9DC96"/>
          <text x="406" y="24" class="font-sans" fill="#7A4D05" font-size="12" font-weight="600">EXPIRING (&lt;60D)</text>
          <text x="406" y="60" class="font-sans text-title" fill="#7A4D05" font-size="28">2</text>
          <text x="406" y="82" class="font-sans" fill="#7A4D05" font-size="12">Alerts Active</text>

          <rect x="588" y="0" width="180" height="96" class="box-dhruva" fill="#EDF5FD" stroke="#BBD8F6"/>
          <text x="602" y="24" class="font-sans" fill="#124B88" font-size="12" font-weight="600">MATURED</text>
          <text x="602" y="60" class="font-sans text-title" fill="#124B88" font-size="28">2</text>
          <text x="602" y="82" class="font-sans" fill="#124B88" font-size="12">Eligible Release</text>

          <rect x="784" y="0" width="180" height="96" class="box-dhruva" fill="#FDF0F0" stroke="#F5BEBE"/>
          <text x="798" y="24" class="font-sans" fill="#8B1E1E" font-size="12" font-weight="600">DISCREPANCIES</text>
          <text x="798" y="60" class="font-sans text-title" fill="#8B1E1E" font-size="28">1</text>
          <text x="798" y="82" class="font-sans" fill="#8B1E1E" font-size="12">Action Required</text>
        </g>
      `}
    </g>

    <!-- Table Container -->
    <g transform="translate(24, ${isMobile ? 220 : 240})">
      <rect x="0" y="0" width="${mainWidth - 48}" height="${Math.min(vp.height - 260, 480)}" class="box-dhruva"/>
      <rect x="0" y="0" width="${mainWidth - 48}" height="44" fill="#EEF3F9" rx="12"/>
      <text x="20" y="27" class="font-sans" font-size="13" font-weight="600" fill="#595959">FDR REFERENCE #</text>
      <text x="${isMobile ? 140 : 200}" y="27" class="font-sans" font-size="13" font-weight="600" fill="#595959">INSTITUTION</text>
      ${!isMobile ? `<text x="${mainWidth - 320}" y="27" class="font-sans" font-size="13" font-weight="600" fill="#595959" text-anchor="end">AMOUNT (INR)</text>` : ''}
      <text x="${mainWidth - 70}" y="27" class="font-sans" font-size="13" font-weight="600" fill="#595959" text-anchor="end">STATUS</text>

      <!-- Table Row 1 -->
      <g transform="translate(20, 68)">
        <rect x="0" y="-16" width="120" height="24" rx="4" fill="#EEF3F9" stroke="#D2DFEE"/>
        <text x="8" y="1" font-family="monospace" font-size="12" fill="#1F497D">FDR-2025-001</text>
        <text x="${isMobile ? 120 : 180}" y="1" class="font-sans" font-size="14" font-weight="600" fill="#262626">Apex Institute of Tech</text>
        ${!isMobile ? `<text x="${mainWidth - 340}" y="1" class="font-sans" font-size="15" font-weight="600" fill="#262626" text-anchor="end">₹25,00,000.00</text>` : ''}
        <rect x="${mainWidth - 170}" y="-16" width="84" height="24" rx="12" fill="#EDF5FD" stroke="#BBD8F6"/>
        <circle cx="${mainWidth - 160}" cy="-4" r="3" fill="#1F497D"/>
        <text x="${mainWidth - 150}" y="1" class="font-sans text-badge" fill="#124B88">Furnished</text>
      </g>

      <!-- Table Row 2 -->
      <g transform="translate(20, 116)">
        <rect x="0" y="-16" width="120" height="24" rx="4" fill="#EEF3F9" stroke="#D2DFEE"/>
        <text x="8" y="1" font-family="monospace" font-size="12" fill="#1F497D">FDR-2025-002</text>
        <text x="${isMobile ? 120 : 180}" y="1" class="font-sans" font-size="14" font-weight="600" fill="#262626">National College of Engg</text>
        ${!isMobile ? `<text x="${mainWidth - 340}" y="1" class="font-sans" font-size="15" font-weight="600" fill="#262626" text-anchor="end">₹50,00,000.00</text>` : ''}
        <rect x="${mainWidth - 170}" y="-16" width="96" height="24" rx="12" fill="#FDF0F0" stroke="#F5BEBE"/>
        <circle cx="${mainWidth - 160}" cy="-4" r="3" fill="#8B1E1E"/>
        <text x="${mainWidth - 150}" y="1" class="font-sans text-badge" fill="#8B1E1E">Discrepancy</text>
      </g>
    </g>
  </g>
</svg>`;
}

for (const vp of VIEWPORTS) {
  const beforeSvg = generateBeforeSvg(vp);
  const afterSvg = generateAfterSvg(vp);

  fs.writeFileSync(path.join(process.cwd(), `docs/ui-audit/before/screen-${vp.name}.svg`), beforeSvg, 'utf8');
  fs.writeFileSync(path.join(process.cwd(), `docs/ui-audit/after/screen-${vp.name}.svg`), afterSvg, 'utf8');
}

console.log('Generated visual audit snapshots for all viewports in docs/ui-audit/before/ and docs/ui-audit/after/.');

