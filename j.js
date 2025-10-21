// Data storage
let candidates = [];
let jobRequirements = null;
let candidateVersions = {};

// Initialize with one skill input
addSkillInput();
addReqSkillInput();

// Load data from memory
loadData();

function addSkillInput() {
    const container = document.getElementById('skillsContainer');
    const div = document.createElement('div');
    div.className = 'skill-input-group';
    div.innerHTML = `
        <input type="text" placeholder="Skill name (e.g., JavaScript)" required>
        <select required>
            <option value="">Select Level</option>
            <option value="1">Beginner</option>
            <option value="2">Intermediate</option>
            <option value="3">Advanced</option>
            <option value="4">Expert</option>
        </select>
    `;
    container.appendChild(div);
}

function addReqSkillInput() {
    const container = document.getElementById('reqSkillsContainer');
    const div = document.createElement('div');
    div.className = 'skill-input-group';
    div.innerHTML = `
        <input type="text" placeholder="Required skill name" required>
        <select required>
            <option value="">Min Level</option>
            <option value="1">Beginner</option>
            <option value="2">Intermediate</option>
            <option value="3">Advanced</option>
            <option value="4">Expert</option>
        </select>
    `;
    container.appendChild(div);
}

// Candidate Form Submission
document.getElementById('candidateForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const name = document.getElementById('candidateName').value;
    const email = document.getElementById('candidateEmail').value;
    const experience = parseInt(document.getElementById('candidateExp').value);
    const certs = document.getElementById('candidateCerts').value.split(',').map(s => s.trim()).filter(s => s);
    
    const skillInputs = document.querySelectorAll('#skillsContainer .skill-input-group');
    const skills = {};
    skillInputs.forEach(group => {
        const skillName = group.querySelector('input').value;
        const skillLevel = parseInt(group.querySelector('select').value);
        if (skillName && skillLevel) {
            skills[skillName] = skillLevel;
        }
    });

    const candidate = {
        id: Date.now(),
        name,
        email,
        experience,
        skills,
        certifications: certs,
        version: 1,
        createdAt: new Date().toISOString()
    };

    // Version control
    if (!candidateVersions[email]) {
        candidateVersions[email] = [];
    }
    candidateVersions[email].push({...candidate, timestamp: new Date().toISOString()});

    candidates.push(candidate);
    saveData();
    displayCandidates();
    updateMatrix();
    this.reset();
    document.getElementById('skillsContainer').innerHTML = '';
    addSkillInput();
    alert('Candidate profile saved successfully!');
});

// Job Form Submission
document.getElementById('jobForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const title = document.getElementById('jobTitle').value;
    const certs = document.getElementById('jobCerts').value.split(',').map(s => s.trim()).filter(s => s);
    const minExp = parseInt(document.getElementById('jobMinExp').value);
    
    const skillInputs = document.querySelectorAll('#reqSkillsContainer .skill-input-group');
    const skills = {};
    skillInputs.forEach(group => {
        const skillName = group.querySelector('input').value;
        const minLevel = parseInt(group.querySelector('select').value);
        if (skillName && minLevel) {
            skills[skillName] = minLevel;
        }
    });

    jobRequirements = {
        title,
        skills,
        certifications: certs,
        minExperience: minExp
    };

    saveData();
    displayJobRequirements();
    updateMatrix();
    alert('Job requirements saved successfully!');
});

function displayCandidates() {
    const list = document.getElementById('candidateList');
    if (candidates.length === 0) {
        list.innerHTML = '<p style="color: #6c757d; text-align: center; padding: 20px;">No candidates added yet.</p>';
        return;
    }

    list.innerHTML = candidates.map(c => `
        <div class="candidate-card">
            <div class="candidate-header">
                <div class="candidate-name">${c.name}</div>
                <div class="version-badge">v${c.version}</div>
            </div>
            <p><strong>Email:</strong> ${c.email}</p>
            <p><strong>Experience:</strong> ${c.experience} years</p>
            <p><strong>Skills:</strong> ${Object.entries(c.skills).map(([skill, level]) => `<span class="skill-tag">${skill} (L${level})</span>`).join('')}</p>
            ${c.certifications.length > 0 ? `<p><strong>Certifications:</strong> ${c.certifications.join(', ')}</p>` : ''}
            <button class="btn btn-secondary" onclick="viewVersionHistory('${c.email}')">Version History</button>
        </div>
    `).join('');
}

function displayJobRequirements() {
    const display = document.getElementById('jobRequirementDisplay');
    if (!jobRequirements) {
        display.innerHTML = '';
        return;
    }

    display.innerHTML = `
        <div class="report-section">
            <h3>Current Job Requirements: ${jobRequirements.title}</h3>
            <p><strong>Required Skills:</strong></p>
            ${Object.entries(jobRequirements.skills).map(([skill, level]) => `<span class="skill-tag required">${skill} (Min L${level})</span>`).join('')}
            <p style="margin-top: 15px;"><strong>Preferred Certifications:</strong> ${jobRequirements.certifications.join(', ') || 'None'}</p>
            <p><strong>Minimum Experience:</strong> ${jobRequirements.minExperience} years</p>
        </div>
    `;
}

function updateMatrix() {
    const display = document.getElementById('matrixDisplay');
    
    if (!jobRequirements || candidates.length === 0) {
        display.innerHTML = '<p style="color: #6c757d; text-align: center; padding: 40px;">Add candidates and job requirements to view the skill matrix.</p>';
        return;
    }

    const requiredSkills = Object.keys(jobRequirements.skills);
    
    let html = '<table class="matrix-table"><thead><tr><th>Candidate</th>';
    requiredSkills.forEach(skill => {
        html += `<th>${skill}<br>(Min L${jobRequirements.skills[skill]})</th>`;
    });
    html += '<th>Match Score</th></tr></thead><tbody>';

    candidates.forEach(candidate => {
        let matchCount = 0;
        let totalSkills = requiredSkills.length;

        html += `<tr><td><strong>${candidate.name}</strong></td>`;
        
        requiredSkills.forEach(skill => {
            const candidateLevel = candidate.skills[skill] || 0;
            const requiredLevel = jobRequirements.skills[skill];
            let cellClass = 'match-none';
            let cellText = 'Missing';

            if (candidateLevel >= requiredLevel) {
                matchCount++;
                if (candidateLevel > requiredLevel) {
                    cellClass = 'match-exceed';
                    cellText = `L${candidateLevel} ✓+`;
                } else {
                    cellClass = 'match-full';
                    cellText = `L${candidateLevel} ✓`;
                }
            } else if (candidateLevel > 0) {
                cellClass = 'match-partial';
                cellText = `L${candidateLevel} ✗`;
            }

            html += `<td class="match-cell ${cellClass}">${cellText}</td>`;
        });

        const matchPercent = Math.round((matchCount / totalSkills) * 100);
        html += `<td><strong>${matchPercent}%</strong></td></tr>`;
    });

    html += '</tbody></table>';
    display.innerHTML = html;

    // Update reports
    generateReports();
}

function generateReports() {
    const reportDisplay = document.getElementById('reportDisplay');
    
    if (!jobRequirements || candidates.length === 0) {
        reportDisplay.innerHTML = '<p style="color: #6c757d; text-align: center; padding: 40px;">Add candidates and job requirements to generate reports.</p>';
        return;
    }

    const requiredSkills = Object.keys(jobRequirements.skills);
    const analysis = candidates.map(candidate => {
        let matches = 0;
        let gaps = [];
        let exceeds = [];

        requiredSkills.forEach(skill => {
            const candidateLevel = candidate.skills[skill] || 0;
            const requiredLevel = jobRequirements.skills[skill];

            if (candidateLevel >= requiredLevel) {
                matches++;
                if (candidateLevel > requiredLevel) {
                    exceeds.push(`${skill} (L${candidateLevel} vs L${requiredLevel})`);
                }
            } else {
                gaps.push(`${skill} (Has L${candidateLevel}, needs L${requiredLevel})`);
            }
        });

        const expMatch = candidate.experience >= jobRequirements.minExperience;
        const matchPercent = Math.round((matches / requiredSkills.length) * 100);

        return {
            candidate,
            matchPercent,
            matches,
            gaps,
            exceeds,
            expMatch
        };
    });

    // Sort by match percentage
    analysis.sort((a, b) => b.matchPercent - a.matchPercent);

    let html = '<div class="report-section"><h3>Overall Statistics</h3><div class="stat-grid">';
    html += `
        <div class="stat-card">
            <div class="stat-value">${candidates.length}</div>
            <div class="stat-label">Total Candidates</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${analysis.filter(a => a.matchPercent === 100).length}</div>
            <div class="stat-label">Perfect Matches</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${analysis.filter(a => a.matchPercent >= 80).length}</div>
            <div class="stat-label">Strong Candidates (≥80%)</div>
        </div>
        <div class="stat-card">
            <div class="stat-value">${Math.round(analysis.reduce((sum, a) => sum + a.matchPercent, 0) / analysis.length) || 0}%</div>
            <div class="stat-label">Average Match Rate</div>
        </div>
    `;
    html += '</div></div>';

    // Individual candidate reports
    html += '<div class="report-section"><h3>Candidate Analysis</h3>';
    analysis.forEach(a => {
        html += `
            <div class="candidate-card">
                <div class="candidate-header">
                    <div class="candidate-name">${a.candidate.name}</div>
                    <div class="version-badge">${a.matchPercent}% Match</div>
                </div>
                <p><strong>Skills Match:</strong> ${a.matches} of ${requiredSkills.length} required skills</p>
                <p><strong>Experience:</strong> ${a.candidate.experience} years ${a.expMatch ? '✓' : `(needs ${jobRequirements.minExperience})`}</p>
                ${a.exceeds.length > 0 ? `<p><strong>Exceeds in:</strong> ${a.exceeds.join(', ')}</p>` : ''}
                ${a.gaps.length > 0 ? `
                    <p><strong>Skill Gaps:</strong></p>
                    <div class="gap-list">
                        ${a.gaps.map(gap => `<div class="gap-item">${gap}</div>`).join('')}
                    </div>
                ` : '<p style="color: #28a745;"><strong>✓ All required skills met!</strong></p>'}
            </div>
        `;
    });
    html += '</div>';

    reportDisplay.innerHTML = html;
}

function viewVersionHistory(email) {
    const versions = candidateVersions[email] || [];
    if (versions.length === 0) {
        alert('No version history available.');
        return;
    }

    let html = `<div class="report-section"><h3>Version History for ${versions[0].name}</h3><div class="version-history">`;
    versions.forEach((v, idx) => {
        html += `
            <div class="version-item">
                <strong>Version ${idx + 1}</strong>
                <p>Skills: ${Object.entries(v.skills).map(([s, l]) => `${s} (L${l})`).join(', ')}</p>
                <p>Experience: ${v.experience} years</p>
                <div class="version-timestamp">${new Date(v.timestamp).toLocaleString()}</div>
            </div>
        `;
    });
    html += '</div></div>';

    document.getElementById('reportDisplay').innerHTML = html;
    switchTab('reports');
}

function switchTab(tabName) {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
    
    event.target.classList.add('active');
    document.getElementById(tabName).classList.add('active');
}

function saveData() {
    const data = {
        candidates,
        jobRequirements,
        candidateVersions
    };
    window.appData = data;
}

function loadData() {
    if (window.appData) {
        candidates = window.appData.candidates || [];
        jobRequirements = window.appData.jobRequirements || null;
        candidateVersions = window.appData.candidateVersions || {};
        displayCandidates();
        displayJobRequirements();
        updateMatrix();
    }
}
