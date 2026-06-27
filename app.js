// Global state
let fleetData = [];
let currentPage = 1;
const recordsPerPage = 15;
let currentFilter = 'all';
let searchQuery = '';

// Checkpoint data definitions
const checkpoints = [
    { name: 'Power House Bhilai', baseAqi: 198, flowRate: 2450, code: 'PH', x: 180, y: 230 },
    { name: 'Charoda', baseAqi: 160, flowRate: 1850, code: 'CH', x: 270, y: 215 },
    { name: 'Kumhari', baseAqi: 165, flowRate: 2100, code: 'KU', x: 360, y: 217 },
    { name: 'Tatibandh', baseAqi: 182, flowRate: 3100, code: 'TA', x: 510, y: 235 },
    { name: 'Telibandha', baseAqi: 154, flowRate: 1550, code: 'TE', x: 610, y: 250 },
    { name: 'Rawabhata', baseAqi: 210, flowRate: 1400, code: 'RB', x: 640, y: 100 },
    { name: 'Mandhar', baseAqi: 188, flowRate: 980, code: 'MA', x: 710, y: 140 },
    { name: 'Mandir Hasaud', baseAqi: 175, flowRate: 1200, code: 'MH', x: 680, y: 380 }
];

// Transporters list for data generation
const transporters = [
    "Raipur Mining Logistics",
    "Bhilai Industrial Carriers",
    "Chhattisgarh Coal Transport Co.",
    "Kumhari Mineral Haulers",
    "Durg Roadways Corp.",
    "Rawabhata Sponge Carriers",
    "Mandhar Cement Transport",
    "Tatibandh Heavy Logix",
    "Dhamtari Sand Movers",
    "Kalinga Coal Logistics",
    "Mahanadi Transport Union",
    "BSP Steel Logisticians",
    "Tri-City Heavy Logistics",
    "Chola Dry Bulk Transport"
];

// Cargo types
const cargoMaterials = ["Coal", "Fly Ash", "Iron Ore", "Cement Clinker", "Slag", "Bauxite"];

// Initialize application
document.addEventListener("DOMContentLoaded", () => {
    // Start Clock
    updateClock();
    setInterval(updateClock, 1000);

    // Generate simulated fleet data (1,200 vehicles)
    generateFleetData();

    // Initial render
    renderOverview();
    renderFleetTable();
    calculateImpact();

    // Start Simulation Telemetry (Passings & Violations)
    startTelemetrySimulation();
});

// Update Header clock
function updateClock() {
    const now = new Date();
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    const seconds = String(now.getSeconds()).padStart(2, '0');
    document.getElementById("live-clock").textContent = `${hours}:${minutes}:${seconds}`;
}

// Generate the 1,200 trucks
function generateFleetData() {
    const seedNum = 1200;
    
    // Using a deterministic-like generation loop
    for (let i = 1; i <= seedNum; i++) {
        const isRaipurRto = i % 2 === 0;
        const rtoStr = isRaipurRto ? "CG-04" : "CG-07";
        const series = String.fromCharCode(65 + (i % 26)) + String.fromCharCode(65 + ((i + 7) % 26));
        const num = String(1000 + (i * 7) % 9000);
        const licensePlate = `${rtoStr}-${series}-${num}`;
        
        const transporter = transporters[i % transporters.length];
        const cargo = cargoMaterials[i % cargoMaterials.length];
        
        // 84.2% overall compliance, let's distribute status
        // Compliant = FRP Covered & EPDM compressed
        // Warning = FRP open, but tailgate OK
        // Violation = Cover open & tailgate leak OR tailgate leak
        let coverStatus = "Sealed";
        let gasketStatus = "Compressed";
        let overallStatus = "compliant";
        
        const rand = i % 100;
        if (rand < 84) {
            // Compliant
            coverStatus = "Sealed";
            gasketStatus = "Compressed";
            overallStatus = "compliant";
        } else if (rand < 93) {
            // Warning (Partially sealed/Cover open)
            coverStatus = "Open";
            gasketStatus = "Compressed";
            overallStatus = "warning";
        } else {
            // Violation (EPDM Leakage / Completely Unsealed)
            coverStatus = Math.random() > 0.5 ? "Open" : "Sealed";
            gasketStatus = "Leaking";
            overallStatus = "violation";
        }
        
        const lastNode = checkpoints[i % checkpoints.length].name;
        
        fleetData.push({
            id: i,
            plate: licensePlate,
            transporter: transporter,
            cargo: cargo,
            cover: coverStatus,
            gasket: gasketStatus,
            status: overallStatus,
            node: lastNode,
            timestamp: new Date(Date.now() - (i * 90000)) // historical timestamps
        });
    }
}

// Switch between tabs
function switchTab(tabId) {
    // Hide all sections
    document.querySelectorAll(".tab-pane").forEach(pane => {
        pane.classList.remove("active");
    });
    
    // Deactivate all buttons
    document.querySelectorAll(".menu-item").forEach(btn => {
        btn.classList.remove("active");
    });
    
    // Show active pane and button
    document.getElementById(`tab-${tabId}`).classList.add("active");
    document.getElementById(`btn-${tabId}`).classList.add("active");

    if (tabId === 'fleet') {
        renderFleetTable();
    } else if (tabId === 'overview') {
        renderOverview();
    }
}

// Render Overview page lists and telemetry
function renderOverview() {
    const checkpointListContainer = document.getElementById("checkpoint-telemetry-list");
    checkpointListContainer.innerHTML = "";
    
    // Count active fleet compliance
    const totals = getFleetTotals();
    document.getElementById("val-overall-compliance").textContent = `${totals.compliancePct}%`;
    document.getElementById("val-compliant-count").textContent = totals.compliantCount.toLocaleString();
    
    // Render list of checkpoints
    checkpoints.forEach(cp => {
        // Adjust individual AQI slightly based on regional fleet compliance
        const adoption = parseFloat(document.getElementById("slide-adoption").value) / 100;
        const speed = parseFloat(document.getElementById("slide-speed").value);
        
        // Speed effect and cover compliance affect local AQI
        const complianceModifier = (1 - adoption) * 45;
        const speedModifier = (speed - 40) * 0.8;
        const currentAqi = Math.round(cp.baseAqi + complianceModifier + speedModifier);
        
        let aqiClass = "green-text";
        let aqiStatus = "Good";
        if (currentAqi > 180) {
            aqiClass = "red-text";
            aqiStatus = "Poor";
        } else if (currentAqi > 100) {
            aqiClass = "orange-text";
            aqiStatus = "Moderate";
        }
        
        // Count compliant vehicles recently crossed this node (mocked from database)
        const recentCrossed = Math.round(cp.flowRate * (0.8 + Math.random() * 0.4));
        const nonCompliantCount = Math.round(recentCrossed * (1 - adoption));

        const item = document.createElement("div");
        item.className = "checkpoint-item";
        item.onclick = () => showCheckpointDetails(cp.name);
        item.innerHTML = `
            <div class="checkpoint-info">
                <span class="checkpoint-name">${cp.name}</span>
                <span class="checkpoint-flow">24h Traffic: <strong>${recentCrossed.toLocaleString()}</strong> Heavy Vehicles</span>
            </div>
            <div class="checkpoint-aqi-box">
                <span class="checkpoint-aqi-val ${aqiClass}">${currentAqi} AQI</span>
                <span class="aqi-badge ${aqiStatus.toLowerCase()}">${aqiStatus}</span>
            </div>
        `;
        checkpointListContainer.appendChild(item);
        
        // Update SVG map AQI labels
        const aqiTextEl = document.getElementById(`map-${cp.code.toLowerCase()}-aqi`);
        if (aqiTextEl) {
            aqiTextEl.textContent = currentAqi;
            aqiTextEl.className = aqiClass;
        }

        // Update Map Node Colors based on AQI
        const rectEl = document.getElementById(`map-${cp.code.toLowerCase()}-rect`);
        const pulseEl = document.getElementById(`map-${cp.code.toLowerCase()}-pulse`);
        if (rectEl && pulseEl) {
            let color = "#10b981"; // green
            if (currentAqi > 180) color = "#ef4444"; // red
            else if (currentAqi > 100) color = "#f59e0b"; // orange
            
            rectEl.setAttribute("fill", color);
            pulseEl.setAttribute("fill", color);
        }
    });
}

// Helper to count compliance
function getFleetTotals() {
    const compliantCount = fleetData.filter(v => v.status === 'compliant').length;
    const compliancePct = ((compliantCount / fleetData.length) * 100).toFixed(1);
    return {
        compliantCount: compliantCount,
        compliancePct: compliancePct
    };
}

// Render Fleet Table with Paging & Filters
function renderFleetTable() {
    const tbody = document.getElementById("fleet-table-body");
    tbody.innerHTML = "";
    
    // Filter data
    let filtered = fleetData;
    
    if (currentFilter !== 'all') {
        filtered = filtered.filter(v => v.status === currentFilter);
    }
    
    if (searchQuery.trim() !== '') {
        const query = searchQuery.toLowerCase();
        filtered = filtered.filter(v => 
            v.plate.toLowerCase().includes(query) || 
            v.transporter.toLowerCase().includes(query) ||
            v.cargo.toLowerCase().includes(query)
        );
    }
    
    // Pagination math
    const totalRecords = filtered.length;
    const totalPages = Math.ceil(totalRecords / recordsPerPage) || 1;
    
    if (currentPage > totalPages) currentPage = totalPages;
    if (currentPage < 1) currentPage = 1;
    
    const startIndex = (currentPage - 1) * recordsPerPage;
    const endIndex = Math.min(startIndex + recordsPerPage, totalRecords);
    
    const pageRecords = filtered.slice(startIndex, endIndex);
    
    // Update pagination UI labels
    document.getElementById("pagination-info-text").textContent = 
        totalRecords === 0 
        ? "No matching vehicles found" 
        : `Showing ${startIndex + 1}-${endIndex} of ${totalRecords} vehicles`;
        
    document.getElementById("btn-prev-page").disabled = currentPage === 1;
    document.getElementById("btn-next-page").disabled = currentPage === totalPages;
    
    // Render rows
    pageRecords.forEach(v => {
        let coverBadge = `<span style="color: #10b981;">● Closed</span>`;
        if (v.cover === 'Open') {
            coverBadge = `<span style="color: #f59e0b;">▲ Open (Warning)</span>`;
        }
        
        let gasketBadge = `<span style="color: #10b981;">● Compressed</span>`;
        if (v.gasket === 'Leaking') {
            gasketBadge = `<span style="color: #ef4444;">✖ Leak Detected</span>`;
        }
        
        let statusBadge = '';
        if (v.status === 'compliant') statusBadge = `<span class="status-row-badge green">Sealed</span>`;
        else if (v.status === 'warning') statusBadge = `<span class="status-row-badge orange">Open Lid</span>`;
        else statusBadge = `<span class="status-row-badge red">Leaking</span>`;

        const tr = document.createElement("tr");
        tr.innerHTML = `
            <td style="font-family: var(--font-heading); font-weight: 600; color: var(--accent-cyan);">${v.plate}</td>
            <td>${v.transporter}</td>
            <td><strong>${v.cargo}</strong></td>
            <td>${coverBadge}</td>
            <td>${gasketBadge}</td>
            <td>${statusBadge}</td>
            <td>${v.node}</td>
        `;
        tbody.appendChild(tr);
    });
}

function prevPage() {
    if (currentPage > 1) {
        currentPage--;
        renderFleetTable();
    }
}

function nextPage() {
    currentPage++;
    renderFleetTable();
}

function filterFleet() {
    searchQuery = document.getElementById("fleet-search").value;
    currentPage = 1;
    renderFleetTable();
}

function filterFleetByStatus(status) {
    currentFilter = status;
    
    // Reset active buttons
    document.querySelectorAll(".filter-btn").forEach(btn => {
        btn.classList.remove("active");
    });
    
    // Activate target
    const btnMap = {
        'all': 'filter-all',
        'compliant': 'filter-compliant',
        'warning': 'filter-warning',
        'violation': 'filter-violation'
    };
    
    document.getElementById(btnMap[status]).classList.add("active");
    currentPage = 1;
    renderFleetTable();
}

// Environmental Calculator Logic
function calculateImpact() {
    const adoption = parseFloat(document.getElementById("slide-adoption").value);
    const speed = parseFloat(document.getElementById("slide-speed").value);
    const sprinkling = parseFloat(document.getElementById("slide-sprinkling").value);
    
    // Sync slider number labels
    document.getElementById("val-slide-adoption").textContent = adoption;
    document.getElementById("val-slide-speed").textContent = speed;
    document.getElementById("val-slide-sprinkling").textContent = sprinkling;
    
    // 1. Dust Prevented Math (total capacity of pilot to prevent is 51.2 Tons/day)
    // Sealing adoption prevents up to 60% of emissions (30.7 tons)
    // Speed reduction (aerodynamic drag and road lift reduction)
    // Chemical road sprinkling prevents up to 40% of road dust (20.5 tons)
    const coverEffect = 30.72 * (adoption / 100) * (1 - (speed - 45)/100);
    const roadEffect = 20.48 * (sprinkling / 100) * (1 - (speed - 45)/80);
    
    let totalPrevented = Math.max(0, Math.min(51.2, coverEffect + roadEffect));
    document.getElementById("val-dust-prevented").innerHTML = `${totalPrevented.toFixed(1)} <span class="unit">Tons/Day</span>`;
    document.getElementById("calc-dust-saved").innerHTML = `${totalPrevented.toFixed(1)} <span class="unit">Tons/Day</span>`;
    
    // Update overview bar chart texts
    const preventedPct = ((totalPrevented / 51.2) * 100).toFixed(1);
    document.getElementById("lbl-prevented-pct").textContent = `${preventedPct}% (${totalPrevented.toFixed(1)} Tons)`;
    
    // Adjust visual representation in overview chart
    const prevCoal = document.querySelector(".bar-fill-prev.coal");
    const prevAsh = document.querySelector(".bar-fill-prev.flyash"); // wait, classes in html are: coal, ash, iron, sand
    const prevBarCoal = document.querySelector(".bar-fill-prev.coal");
    const prevBarAsh = document.querySelector(".bar-fill-prev.ash");
    const prevBarIron = document.querySelector(".bar-fill-prev.iron");
    const prevBarSand = document.querySelector(".bar-fill-prev.sand");
    if (prevBarCoal) prevBarCoal.style.width = `${(40 * (adoption / 100))}%`;
    if (prevBarAsh) prevBarAsh.style.width = `${(30 * (adoption / 100))}%`;
    if (prevBarIron) prevBarIron.style.width = `${(20 * (adoption / 100))}%`;
    if (prevBarSand) prevBarSand.style.width = `${(10 * (adoption / 100))}%`;
    
    // 2. AQI reduction math (Base is 205, max reduction is ~68 points)
    const baseAqiVal = 205;
    const aqiRed = (totalPrevented / 51.2) * 55 + (45 - speed) * 0.6 + (sprinkling / 100) * 10;
    const currentCorridorAqi = Math.max(60, Math.round(baseAqiVal - aqiRed));
    
    document.getElementById("val-corridor-aqi").textContent = currentCorridorAqi;
    document.getElementById("calc-aqi-reduction").innerHTML = `-${Math.round(aqiRed)} <span class="unit">Points</span>`;
    
    // AQI Status categorization
    const statusEl = document.getElementById("lbl-corridor-aqi-status");
    let statusTxt = "Satisfactory";
    let statusClass = "satisfactory";
    let statusColor = "#3b82f6";
    
    if (currentCorridorAqi > 200) {
        statusTxt = "Poor / Hazardous";
        statusClass = "poor";
        statusColor = "#ef4444";
    } else if (currentCorridorAqi > 100) {
        statusTxt = "Moderate / Warning";
        statusClass = "moderate";
        statusColor = "#f59e0b";
    } else {
        statusTxt = "Satisfactory / Good";
        statusClass = "good";
        statusColor = "#10b981";
    }
    
    statusEl.textContent = statusTxt;
    statusEl.className = `aqi-badge ${statusClass}`;
    
    // 3. Weekly Fuel Saved (Aerodynamic Vortex deflector effect)
    // 1200 dumpers * 80 km/day * 7 days * 0.08 L/km * 92 Rs/L * (adoption / 100)
    // plus speed optimization (optimal commercial truck efficiency is around 45-50 km/h)
    const speedFuelFactor = 1 - Math.abs(speed - 45)/100;
    const weeklyFuelSavedVal = Math.round(1200 * 80 * 7 * 0.075 * 92 * (adoption / 100) * speedFuelFactor);
    document.getElementById("calc-fuel-saved").textContent = `₹ ${weeklyFuelSavedVal.toLocaleString('en-IN')}`;
    
    // 4. Monthly Fines Collected (₹5,000 fine per unsealed truck caught at gantry)
    // Fines decrease as adoption increases
    const activeViolationsCount = 1200 * (1 - (adoption / 100));
    const monthlyFinesVal = Math.round(activeViolationsCount * 0.16 * 5000); // 16% violation catch rate per month
    document.getElementById("calc-fines-collected").textContent = `₹ ${monthlyFinesVal.toLocaleString('en-IN')}`;
    
    // Move AQI projection pins on the bar
    // The bar range is 0 to 400 AQI, where 100% width = 400 AQI.
    // Original pin: 205 AQI -> (205 / 400) * 100 = 51.2%
    // Projected pin: currentCorridorAqi -> (currentCorridorAqi / 400) * 100
    const originalPinLeft = (205 / 400) * 100;
    const projectedPinLeft = (currentCorridorAqi / 400) * 100;
    
    document.getElementById("pin-base-aqi").style.left = `${originalPinLeft}%`;
    document.getElementById("pin-proj-aqi").style.left = `${projectedPinLeft}%`;
    document.getElementById("pin-proj-aqi").querySelector(".pin-lbl").textContent = `Projected (${currentCorridorAqi})`;
}

// Show Checkpoint details modal or alert (interactive action)
function showCheckpointDetails(name) {
    const cp = checkpoints.find(c => c.name === name);
    if (!cp) return;
    
    const adoption = parseFloat(document.getElementById("slide-adoption").value) / 100;
    const speed = parseFloat(document.getElementById("slide-speed").value);
    const localAqi = Math.round(cp.baseAqi + (1 - adoption) * 45 + (speed - 40) * 0.8);
    
    alert(`
=== CHECKPOINT GASTRY TELEMETRY ===
Node Name: ${cp.name}
Code: ${cp.code}
Coordinates: [NH-53 Point Ref: ${cp.x}, ${cp.y}]
Current AQI: ${localAqi} (${localAqi > 180 ? 'Poor' : 'Moderate'})
24-Hour Traffic: ${cp.flowRate} Commercial Vehicles
Automated Cameras: ACTIVE
RFID Receivers: CALIBRATED & ONLINE
    `);
}

// Telemetry Simulator
function startTelemetrySimulation() {
    const violationsFeed = document.getElementById("live-violations-ticker");
    
    // Pre-populate some historical violations
    for (let i = 0; i < 4; i++) {
        const randTruck = fleetData[Math.floor(Math.random() * fleetData.length)];
        const cp = checkpoints[Math.floor(Math.random() * checkpoints.length)];
        const date = new Date(Date.now() - (i * 12 * 60000));
        
        // Ensure ticket reflects a violation state
        addViolationTicket(randTruck.plate, randTruck.transporter, cp.name, date, true);
    }
    
    // Periodically run simulation
    setInterval(() => {
        // 1. Pick a random dumper from fleet to cross a checkpoint
        const dumperIndex = Math.floor(Math.random() * fleetData.length);
        const dumper = fleetData[dumperIndex];
        
        // Pick a random checkpoint
        const cp = checkpoints[Math.floor(Math.random() * checkpoints.length)];
        
        // Update its last crossed node
        dumper.node = cp.name;
        dumper.timestamp = new Date();
        
        // Check if dashboard is currently showing fleet table, and update the row if it's visible
        if (document.getElementById("tab-fleet").classList.contains("active")) {
            renderFleetTable();
        }
        
        // Trigger a visual ripple on the SVG map for this checkpoint
        const rectEl = document.getElementById(`map-${cp.code.toLowerCase()}-rect`);
        if (rectEl) {
            rectEl.style.transform = "scale(1.8)";
            rectEl.style.transformOrigin = "center";
            setTimeout(() => {
                rectEl.style.transform = "scale(1)";
            }, 800);
        }
        
        // 2. Generate a violation alert if the truck is NOT compliant
        const adoption = parseFloat(document.getElementById("slide-adoption").value);
        // The probability of violation scales based on adoption rate
        const isViolation = dumper.status === 'violation' || (dumper.status === 'warning' && Math.random() > 0.6);
        
        // If the adoption rate slider is high, we simulate lower violation rate
        const skipSimulationAlert = Math.random() * 100 < adoption;
        
        if (isViolation && !skipSimulationAlert) {
            addViolationTicket(dumper.plate, dumper.transporter, cp.name, new Date(), false);
            
            // Trigger Map node red flash briefly
            const pulseEl = document.getElementById(`map-${cp.code.toLowerCase()}-pulse`);
            if (pulseEl) {
                pulseEl.style.animation = "mapNodeGlowRed 0.5s infinite";
                setTimeout(() => {
                    pulseEl.style.animation = "";
                }, 2000);
            }
        }
    }, 4500); // Trigger every 4.5 seconds
}

// Add a citation card
function addViolationTicket(plate, owner, gateName, dateObj, isPrepop) {
    const feed = document.getElementById("live-violations-ticker");
    
    // Formatting time
    const timeStr = String(dateObj.getHours()).padStart(2, '0') + ":" + String(dateObj.getMinutes()).padStart(2, '0');
    
    const citation = document.createElement("div");
    citation.className = "violation-ticket";
    citation.innerHTML = `
        <div class="violation-left">
            <div class="violation-alert-icon">
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.5">
                    <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
                    <line x1="12" y1="9" x2="12" y2="13" />
                    <line x1="12" y1="17" x2="12.01" y2="17" />
                </svg>
            </div>
            <div class="violation-details">
                <h4>Outflow Violation: ${plate}</h4>
                <p>Owner: ${owner} | Gate: <strong>${gateName}</strong></p>
            </div>
        </div>
        <div class="violation-right">
            <span class="violation-fine">₹5,000 Fine</span>
            <div class="violation-time">Today, ${timeStr}</div>
        </div>
    `;
    
    if (isPrepop) {
        feed.appendChild(citation);
    } else {
        // Add to top and trim past 5 entries
        feed.insertBefore(citation, feed.firstChild);
        if (feed.children.length > 6) {
            feed.removeChild(feed.lastChild);
        }
    }
}
