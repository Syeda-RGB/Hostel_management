/* HostelPro — Global JavaScript data layer and page logic */
(function () {
  'use strict';

  const STORAGE = {
    initialized: 'hostelpro_initialized',
    rooms: 'hostelpro_rooms',
    students: 'hostelpro_students',
    allocations: 'hostelpro_allocations',
    checkouts: 'hostelpro_checkouts'
  };

  const DepartmentColors = {
    CS: '#2563EB',
    EE: '#7C3AED',
    ME: '#059669',
    CE: '#D97706',
    Business: '#DB2777',
    Pharmacy: '#0F766E'
  };

  const DurationMonths = {
    '1 month': 1,
    '3 months': 3,
    '6 months': 6,
    '1 year': 12
  };

  const PK_NAMES = [
    ['Ahmed Raza', 'Muhammad Raza'], ['Ali Hassan', 'Nadeem Hassan'], ['Usman Tariq', 'Tariq Mehmood'],
    ['Bilal Khan', 'Javed Khan'], ['Hamza Malik', 'Imran Malik'], ['Fahad Iqbal', 'Iqbal Ahmed'],
    ['Danish Ali', 'Rashid Ali'], ['Saad Anwar', 'Anwar Saeed'], ['Zain Abbas', 'Abbas Hussain'],
    ['Haris Sheikh', 'Khalid Sheikh'], ['Ayesha Noor', 'Sajjad Noor'], ['Fatima Zahra', 'Asif Zahra'],
    ['Mariam Javed', 'Javed Ilyas'], ['Hira Batool', 'Qasim Batool'], ['Sana Tariq', 'Tariq Aziz'],
    ['Mahnoor Akram', 'Akram Shah'], ['Laiba Iqbal', 'Iqbal Qureshi'], ['Iqra Shahid', 'Shahid Mahmood'],
    ['Eman Zafar', 'Zafar Iqbal'], ['Noor Fatima', 'Faisal Ahmed'], ['Talha Ahmed', 'Rauf Ahmed'],
    ['Omer Farooq', 'Farooq Alam'], ['Muneeb Aslam', 'Aslam Baig'], ['Adeel Yousaf', 'Yousaf Gill'],
    ['Sarmad Qureshi', 'Qureshi Latif'], ['Arsalan Butt', 'Rizwan Butt'], ['Taha Naseer', 'Naseer Ahmed'],
    ['Shayan Mir', 'Mir Afzal'], ['Fiza Khan', 'Sohail Khan'], ['Rabia Malik', 'Nisar Malik'],
    ['Areeba Junaid', 'Junaid Iqbal'], ['Hania Amir', 'Amir Shah'], ['Zoya Bashir', 'Bashir Ahmed'],
    ['Kiran Shah', 'Shah Nawaz'], ['Nimra Saeed', 'Saeed Hassan']
  ];

  function uuid() {
    if (window.crypto && typeof window.crypto.randomUUID === 'function') {
      return window.crypto.randomUUID();
    }
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  }

  function read(key) {
    try {
      return JSON.parse(localStorage.getItem(key) || '[]');
    } catch (error) {
      console.error('Failed to parse localStorage key:', key, error);
      return [];
    }
  }

  function write(key, value) {
    localStorage.setItem(key, JSON.stringify(value));
  }

  function todayISO() {
    const d = new Date();
    d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
    return d.toISOString().slice(0, 10);
  }

  function addDays(dateInput, days) {
    const d = new Date(dateInput);
    d.setDate(d.getDate() + days);
    return d.toISOString().slice(0, 10);
  }

  function addMonths(dateInput, months) {
    const d = new Date(dateInput);
    d.setMonth(d.getMonth() + months);
    return d.toISOString().slice(0, 10);
  }

  function formatDate(dateStr) {
    if (!dateStr) return '-';
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
  }

  function daysBetween(start, end) {
    const a = new Date(start + 'T00:00:00');
    const b = new Date(end + 'T00:00:00');
    return Math.floor((b - a) / (1000 * 60 * 60 * 24));
  }

  function debounce(fn, delay = 300) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function normalize(value) {
    return String(value || '').toLowerCase().trim();
  }

  function initials(name) {
    return String(name || '?').split(' ').filter(Boolean).slice(0, 2).map(p => p[0].toUpperCase()).join('') || '?';
  }

  function seedData() {
    const alreadyInitialized = localStorage.getItem(STORAGE.initialized) === 'true';
    const hasAllKeys = localStorage.getItem(STORAGE.rooms) && localStorage.getItem(STORAGE.students) && localStorage.getItem(STORAGE.allocations) && localStorage.getItem(STORAGE.checkouts);
    if (alreadyInitialized && hasAllKeys) return;

    const rooms = [];
    const roomTypes = ['Single', 'Double', 'Triple'];
    for (let floor = 1; floor <= 4; floor += 1) {
      for (let n = 1; n <= 10; n += 1) {
        const idx = (floor - 1) * 10 + (n - 1);
        const type = roomTypes[idx % roomTypes.length];
        const capacity = type === 'Single' ? 1 : type === 'Double' ? 2 : 3;
        let status = 'Available';
        if (idx < 28) status = 'Occupied';
        if (idx >= 38) status = 'Maintenance';
        rooms.push({
          id: uuid(),
          roomNumber: `${floor}${String(n).padStart(2, '0')}`,
          floor: String(floor),
          type,
          capacity,
          currentOccupancy: status === 'Occupied' ? 1 : 0,
          status,
          amenities: idx % 2 === 0 ? ['Wi-Fi', 'Attached Bath'] : ['Wi-Fi', 'AC'],
          notes: status === 'Maintenance' ? 'Scheduled repair and cleaning.' : 'Standard hostel room with study desk and wardrobe.',
          occupants: []
        });
      }
    }

    const departments = ['CS', 'EE', 'ME', 'CE', 'Business', 'Pharmacy'];
    const durations = ['1 month', '3 months', '6 months', '1 year'];
    const students = [];
    const allocations = [];
    const checkouts = [];
    const baseToday = todayISO();

    PK_NAMES.forEach(([fullName, fatherName], index) => {
      const assignedRoom = index < 25 ? rooms[index] : null;
      const studentIdPublic = `STU-${String(index + 1001).slice(-4)}`;
      const checkInDate = addDays(baseToday, -(20 + index * 6));
      const duration = durations[index % durations.length];
      const status = index < 22 ? 'Active' : (index < 25 ? 'Pending' : 'Pending');
      const department = departments[index % departments.length];
      const student = {
        id: uuid(),
        studentId: studentIdPublic,
        fullName,
        fatherName,
        cnic: `${35200 + index}-${1000000 + index * 731}-${index % 10}`,
        contact: `03${String(10 + (index % 80)).padStart(2, '0')}-${String(1000000 + index * 3271).slice(0, 7)}`,
        email: `${fullName.toLowerCase().replace(/\s+/g, '.')}@student.pafiast.edu.pk`,
        department,
        semester: String((index % 8) + 1),
        roomId: assignedRoom ? assignedRoom.id : '',
        roomNo: assignedRoom ? assignedRoom.roomNumber : '-',
        checkInDate: assignedRoom ? checkInDate : '',
        duration: assignedRoom ? duration : '',
        emergencyName: fatherName,
        emergencyPhone: `03${String(20 + (index % 70)).padStart(2, '0')}-${String(7654321 - index * 1132).slice(0, 7)}`,
        status,
        createdAt: addDays(baseToday, -(25 + index * 6)),
        allocationHistory: assignedRoom ? [{ roomNo: assignedRoom.roomNumber, checkInDate, status }] : []
      };
      students.push(student);

      if (assignedRoom) {
        assignedRoom.occupants = [fullName];
        assignedRoom.currentOccupancy = 1;
        assignedRoom.status = 'Occupied';
        const allocation = {
          id: uuid(),
          studentId: student.id,
          publicStudentId: student.studentId,
          fullName,
          roomId: assignedRoom.id,
          roomNo: assignedRoom.roomNumber,
          floor: assignedRoom.floor,
          checkInDate,
          dueDate: addMonths(checkInDate, DurationMonths[duration] || 1),
          duration,
          status: index === 24 ? 'Expired' : status,
          createdAt: checkInDate
        };
        allocations.push(allocation);
      }
    });

    // Keep the required 28 occupied rooms while the allocation seed remains 25 records.
    for (let i = 25; i < 28; i += 1) {
      rooms[i].occupants = ['Reserved Student'];
      rooms[i].currentOccupancy = 1;
      rooms[i].status = 'Occupied';
    }

    allocations.slice(0, 15).forEach((allocation, index) => {
      let dueDate = addDays(baseToday, 20 + index * 2);
      let status = 'Pending Checkout';
      if (index < 3) {
        dueDate = addDays(baseToday, -(index + 3));
        status = 'Overdue';
      }
      if (index === 3) dueDate = baseToday;
      checkouts.push({
        id: uuid(),
        allocationId: allocation.id,
        studentId: allocation.studentId,
        roomId: allocation.roomId,
        dueDate,
        requestedAt: addDays(baseToday, -(index + 1)),
        status,
        roomCondition: '',
        damageDescription: '',
        dues: index % 5 === 0 ? 1500 : 0,
        depositReturn: 20000,
        processedAt: '',
        finalClearance: false
      });
    });

    write(STORAGE.rooms, rooms);
    write(STORAGE.students, students);
    write(STORAGE.allocations, allocations);
    write(STORAGE.checkouts, checkouts);
    localStorage.setItem(STORAGE.initialized, 'true');
  }

  function getRooms() { return read(STORAGE.rooms); }
  function addRoom(data) {
    const rooms = getRooms();
    const room = { id: uuid(), currentOccupancy: 0, occupants: [], status: 'Available', amenities: [], notes: '', ...data };
    rooms.push(room);
    write(STORAGE.rooms, rooms);
    return room;
  }
  function updateRoom(id, data) {
    const rooms = getRooms().map(room => room.id === id ? { ...room, ...data } : room);
    write(STORAGE.rooms, rooms);
    return rooms.find(room => room.id === id);
  }
  function deleteRoom(id) {
    write(STORAGE.rooms, getRooms().filter(room => room.id !== id));
  }

  function getStudents() { return read(STORAGE.students); }
  function addStudent(data) {
    const students = getStudents();
    const student = { id: uuid(), createdAt: todayISO(), allocationHistory: [], status: 'Pending', ...data };
    students.push(student);
    write(STORAGE.students, students);
    return student;
  }
  function updateStudent(id, data) {
    const students = getStudents().map(student => student.id === id ? { ...student, ...data } : student);
    write(STORAGE.students, students);
    return students.find(student => student.id === id);
  }
  function deleteStudent(id) {
    const affectedRooms = getAllocations().filter(allocation => allocation.studentId === id).map(allocation => allocation.roomId);
    write(STORAGE.students, getStudents().filter(student => student.id !== id));
    write(STORAGE.allocations, getAllocations().filter(allocation => allocation.studentId !== id));
    affectedRooms.forEach(roomId => recalculateRoom(roomId));
    write(STORAGE.checkouts, getCheckouts().filter(checkout => checkout.studentId !== id));
  }

  function getAllocations() { return read(STORAGE.allocations); }
  function addAllocation(data) {
    const allocations = getAllocations();
    const allocation = { id: uuid(), createdAt: todayISO(), status: 'Active', ...data };
    allocations.push(allocation);
    write(STORAGE.allocations, allocations);
    markRoomOccupied(allocation.roomId, allocation.fullName);
    return allocation;
  }
  function updateAllocation(id, data) {
    const previous = getAllocations().find(allocation => allocation.id === id);
    const allocations = getAllocations().map(allocation => allocation.id === id ? { ...allocation, ...data } : allocation);
    write(STORAGE.allocations, allocations);
    if (previous && data.roomId && previous.roomId !== data.roomId) {
      recalculateRoom(previous.roomId);
      markRoomOccupied(data.roomId, data.fullName || previous.fullName);
    }
    return allocations.find(allocation => allocation.id === id);
  }
  function removeAllocation(id) {
    const allocation = getAllocations().find(item => item.id === id);
    if (!allocation) return;
    write(STORAGE.allocations, getAllocations().filter(item => item.id !== id));
    updateStudent(allocation.studentId, { status: 'Pending', roomId: '', roomNo: '-', checkInDate: '', duration: '' });
    recalculateRoom(allocation.roomId);
  }

  function getCheckouts() { return read(STORAGE.checkouts); }
  function processCheckout(allocationId, checkoutData) {
    const allocations = getAllocations();
    const allocation = allocations.find(item => item.id === allocationId);
    if (!allocation) throw new Error('Allocation not found');

    const checkouts = getCheckouts();
    const existingIndex = checkouts.findIndex(item => item.allocationId === allocationId);
    const finalRecord = {
      id: existingIndex > -1 ? checkouts[existingIndex].id : uuid(),
      allocationId,
      studentId: allocation.studentId,
      roomId: allocation.roomId,
      dueDate: checkoutData.dueDate || todayISO(),
      requestedAt: existingIndex > -1 ? checkouts[existingIndex].requestedAt : todayISO(),
      status: 'Checked Out',
      processedAt: todayISO(),
      finalClearance: true,
      ...checkoutData
    };
    if (existingIndex > -1) checkouts[existingIndex] = { ...checkouts[existingIndex], ...finalRecord };
    else checkouts.push(finalRecord);
    write(STORAGE.checkouts, checkouts);

    updateAllocation(allocationId, { status: 'Checked Out' });
    updateStudent(allocation.studentId, { status: 'Checked Out', roomId: '', roomNo: '-', duration: '' });
    recalculateRoom(allocation.roomId);
    return finalRecord;
  }

  function activeAllocationsForRoom(roomId) {
    return getAllocations().filter(allocation => allocation.roomId === roomId && ['Active', 'Pending'].includes(allocation.status));
  }

  function markRoomOccupied(roomId, occupantName) {
    const room = getRooms().find(item => item.id === roomId);
    if (!room) return;
    const names = activeAllocationsForRoom(roomId).map(a => a.fullName);
    if (occupantName && !names.includes(occupantName)) names.push(occupantName);
    updateRoom(roomId, {
      status: 'Occupied',
      currentOccupancy: Math.max(1, names.length),
      occupants: names
    });
  }

  function recalculateRoom(roomId) {
    const room = getRooms().find(item => item.id === roomId);
    if (!room) return;
    if (room.status === 'Maintenance') return;
    const allocations = activeAllocationsForRoom(roomId);
    const occupants = allocations.map(allocation => allocation.fullName);
    const nextStatus = occupants.length > 0 ? 'Occupied' : 'Available';
    updateRoom(roomId, { status: nextStatus, currentOccupancy: occupants.length, occupants });
  }

  function generateStudentId() {
    const students = getStudents();
    const max = students.reduce((highest, student) => {
      const num = parseInt(String(student.studentId || '').replace(/\D/g, ''), 10);
      return Number.isFinite(num) ? Math.max(highest, num) : highest;
    }, 1000);
    return `STU-${String(max + 1).padStart(4, '0')}`;
  }

  function calculateStats() {
    const rooms = getRooms();
    const students = getStudents();
    return {
      totalRooms: rooms.length,
      occupiedRooms: rooms.filter(room => room.status === 'Occupied').length,
      availableRooms: rooms.filter(room => room.status === 'Available').length,
      maintenanceRooms: rooms.filter(room => room.status === 'Maintenance').length,
      totalStudents: students.length,
      activeStudents: students.filter(student => student.status === 'Active').length
    };
  }

  function statusBadge(status) {
    const key = String(status || '').toLowerCase().replace(/\s+/g, '-');
    return `<span class="status-badge status-${key}">${status || 'Unknown'}</span>`;
  }

  function showToast(message, type = 'info') {
    let container = document.getElementById('toastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toastContainer';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `hostel-toast toast-${type}`;
    toast.innerHTML = `<span>${message}</span><button type="button" aria-label="Close">&times;</button>`;
    container.appendChild(toast);
    const close = () => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(10px)';
      setTimeout(() => toast.remove(), 180);
    };
    toast.querySelector('button').addEventListener('click', close);
    setTimeout(close, 3000);
  }

  function setFieldError(field, message) {
    field.classList.add('is-invalid');
    let feedback = field.parentElement.querySelector('.invalid-feedback');
    if (!feedback) {
      feedback = document.createElement('div');
      feedback.className = 'invalid-feedback';
      field.parentElement.appendChild(feedback);
    }
    feedback.textContent = message;
  }

  function clearFieldError(field) {
    field.classList.remove('is-invalid');
    const feedback = field.parentElement.querySelector('.invalid-feedback');
    if (feedback) feedback.textContent = '';
  }

  function validateForm(form) {
    let valid = true;
    const fields = form.querySelectorAll('[data-required]');
    fields.forEach(field => {
      clearFieldError(field);
      if (!String(field.value || '').trim()) {
        setFieldError(field, 'This field is required.');
        valid = false;
      }
    });

    form.querySelectorAll('[data-cnic]').forEach(field => {
      if (field.value && !/^\d{5}-\d{7}-\d$/.test(field.value.trim())) {
        setFieldError(field, 'Use CNIC format XXXXX-XXXXXXX-X.');
        valid = false;
      }
    });

    form.querySelectorAll('[data-phone]').forEach(field => {
      if (field.value && !/^03\d{2}-\d{7}$/.test(field.value.trim())) {
        setFieldError(field, 'Use phone format 03XX-XXXXXXX.');
        valid = false;
      }
    });

    const checkoutDate = form.querySelector('[data-checkout-date]');
    const checkinDate = form.querySelector('[data-checkin-date]');
    if (checkoutDate && checkinDate && checkoutDate.value && checkinDate.value && checkoutDate.value <= checkinDate.value) {
      setFieldError(checkoutDate, 'Checkout date must be after check-in date.');
      valid = false;
    }
    return valid;
  }

  function exportCSV(filename, rows) {
    if (!rows.length) {
      showToast('No data available to export.', 'warning');
      return;
    }
    const headers = Object.keys(rows[0]);
    const escape = value => `"${String(value ?? '').replace(/"/g, '""')}"`;
    const csv = [headers.join(','), ...rows.map(row => headers.map(header => escape(row[header])).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast(`${filename} downloaded successfully.`, 'success');
  }

  function initCommonUI() {
    const page = document.body.dataset.page;
    document.querySelectorAll('.nav-link[data-page], .bottom-nav a[data-page]').forEach(link => {
      link.classList.toggle('active', link.dataset.page === page);
    });

    const toggle = document.getElementById('sidebarToggle');
    const overlay = document.querySelector('.sidebar-overlay');
    if (toggle) toggle.addEventListener('click', () => document.body.classList.toggle('sidebar-open'));
    if (overlay) overlay.addEventListener('click', () => document.body.classList.remove('sidebar-open'));
  }

  function initDashboard() {
    const stats = calculateStats();
    const map = {
      totalRooms: stats.totalRooms,
      occupiedRooms: stats.occupiedRooms,
      availableRooms: stats.availableRooms,
      totalStudents: stats.totalStudents
    };
    Object.entries(map).forEach(([id, value]) => {
      const el = document.getElementById(id);
      if (el) el.textContent = value;
    });

    const recentBody = document.getElementById('recentAllocationsBody');
    if (recentBody) {
      const recent = getAllocations().slice().sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 6);
      recentBody.innerHTML = recent.map(allocation => `
        <tr>
          <td>${allocation.fullName}</td>
          <td>${allocation.roomNo}</td>
          <td>Floor ${allocation.floor}</td>
          <td>${formatDate(allocation.checkInDate)}</td>
          <td>${statusBadge(allocation.status)}</td>
        </tr>
      `).join('');
    }

    if (window.Chart) {
      // Global dark theme defaults
      Chart.defaults.color = 'rgba(230,237,243,0.5)';
      Chart.defaults.borderColor = 'rgba(255,255,255,0.05)';
      Chart.defaults.font.family = 'DM Sans';
      const floors = ['1', '2', '3', '4'];
      const rooms = getRooms();
      const occupied = floors.map(f => rooms.filter(room => room.floor === f && room.status === 'Occupied').length);
      const available = floors.map(f => rooms.filter(room => room.floor === f && room.status === 'Available').length);
      const bar = document.getElementById('occupancyChart');
      if (bar) {
        new Chart(bar, {
          type: 'bar',
          data: {
            labels: floors.map(f => `Floor ${f}`),
            datasets: [
              { label: 'Occupied', data: occupied, backgroundColor: '#F59E0B', borderRadius: 6 },
              { label: 'Available', data: available, backgroundColor: 'rgba(16,185,129,0.7)', borderRadius: 6 }
            ]
          },
          options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: { legend: { position: 'bottom', labels: { color: 'rgba(230,237,243,0.6)', font: { family: 'DM Sans', size: 12 }, boxWidth: 12, padding: 16 } } },
            scales: { x: { grid: { color: 'rgba(255,255,255,0.04)' }, ticks: { color: 'rgba(230,237,243,0.5)', font: { family: 'DM Sans' } } }, y: { beginAtZero: true, ticks: { precision: 0, color: 'rgba(230,237,243,0.5)', font: { family: 'DM Sans' } }, grid: { color: 'rgba(255,255,255,0.04)' } } }
          }
        });
      }
      const doughnut = document.getElementById('statusChart');
      if (doughnut) {
        new Chart(doughnut, {
          type: 'doughnut',
          data: {
            labels: ['Occupied', 'Available', 'Under Maintenance'],
            datasets: [{ data: [stats.occupiedRooms, stats.availableRooms, stats.maintenanceRooms], backgroundColor: ['#F59E0B', '#10B981', '#EF4444'], borderWidth: 0 }]
          },
          options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { position: 'bottom', labels: { color: 'rgba(230,237,243,0.6)', font: { family: 'DM Sans', size: 12 }, boxWidth: 12, padding: 16 } } }, cutout: '70%' }
        });
      }
    }
  }

  function roomCard(room) {
    const occupants = activeAllocationsForRoom(room.id).map(a => a.fullName);
    const displayOccupants = occupants.length ? occupants : (room.occupants || []);
    const chips = displayOccupants.length ? `<div class="room-occupants">${displayOccupants.map(name => `<span class="occupant-chip"><span>${initials(name)}</span>${name}</span>`).join('')}</div>` : '';
    return `
      <article class="room-card border-${room.status.toLowerCase()}" data-room-id="${room.id}">
        <div class="room-card-head">
          <div>
            <h3>${room.roomNumber}</h3>
            <p><i class="bi bi-door-open"></i> ${room.type} Room</p>
          </div>
          <span class="floor-badge">Floor ${room.floor}</span>
        </div>
        <div class="room-meta">
          <span><i class="bi bi-people"></i> ${room.currentOccupancy || 0}/${room.capacity} occupied</span>
          ${statusBadge(room.status)}
        </div>
        ${chips}
        <div class="room-actions">
          <button class="btn btn-sm btn-outline-primary" data-action="edit-room" data-id="${room.id}"><i class="bi bi-pencil"></i> Edit</button>
          <button class="btn btn-sm btn-light" data-action="view-room" data-id="${room.id}"><i class="bi bi-eye"></i> View Details</button>
        </div>
      </article>
    `;
  }

  function initRoomsPage() {
    const grid = document.getElementById('roomsGrid');
    const floorFilter = document.getElementById('floorFilter');
    const statusFilter = document.getElementById('statusFilter');
    const roomSearch = document.getElementById('roomSearch');
    const form = document.getElementById('roomForm');
    const modalEl = document.getElementById('roomModal');
    const detailModalEl = document.getElementById('roomDetailModal');
    let editingId = '';

    const render = () => {
      const floor = floorFilter.value;
      const status = statusFilter.value;
      const search = normalize(roomSearch.value);
      const filtered = getRooms().filter(room => {
        const floorOK = floor === 'All' || room.floor === floor;
        const statusOK = status === 'All' || room.status === status;
        const searchOK = !search || normalize(room.roomNumber).includes(search);
        return floorOK && statusOK && searchOK;
      });
      grid.innerHTML = filtered.map(roomCard).join('') || '<div class="empty-state">No rooms match the selected filters.</div>';
    };

    [floorFilter, statusFilter].forEach(el => el.addEventListener('change', render));
    roomSearch.addEventListener('input', debounce(render));

    document.getElementById('addRoomBtn').addEventListener('click', () => {
      editingId = '';
      form.reset();
      form.querySelectorAll('.is-invalid').forEach(el => clearFieldError(el));
      document.getElementById('roomModalTitle').textContent = 'Add Room';
      new bootstrap.Modal(modalEl).show();
    });

    grid.addEventListener('click', event => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const room = getRooms().find(item => item.id === button.dataset.id);
      if (!room) return;
      if (button.dataset.action === 'edit-room') {
        editingId = room.id;
        document.getElementById('roomModalTitle').textContent = 'Edit Room';
        form.roomNumber.value = room.roomNumber;
        form.floor.value = room.floor;
        form.type.value = room.type;
        form.capacity.value = room.capacity;
        form.notes.value = room.notes || '';
        form.querySelectorAll('input[name="amenities"]').forEach(cb => { cb.checked = (room.amenities || []).includes(cb.value); });
        new bootstrap.Modal(modalEl).show();
      } else {
        const occupants = activeAllocationsForRoom(room.id).map(a => a.fullName).join(', ') || (room.occupants || []).join(', ') || 'No assigned students';
        document.getElementById('roomDetailBody').innerHTML = `
          <div class="detail-grid">
            <p><strong>Room Number:</strong> ${room.roomNumber}</p>
            <p><strong>Floor:</strong> ${room.floor}</p>
            <p><strong>Type:</strong> ${room.type}</p>
            <p><strong>Capacity:</strong> ${room.capacity}</p>
            <p><strong>Status:</strong> ${statusBadge(room.status)}</p>
            <p><strong>Amenities:</strong> ${(room.amenities || []).join(', ') || 'None'}</p>
            <p><strong>Students:</strong> ${occupants}</p>
            <p><strong>Notes:</strong> ${room.notes || 'No notes added.'}</p>
          </div>`;
        new bootstrap.Modal(detailModalEl).show();
      }
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!validateForm(form)) return;
      const amenities = Array.from(form.querySelectorAll('input[name="amenities"]:checked')).map(cb => cb.value);
      const data = {
        roomNumber: form.roomNumber.value.trim(),
        floor: form.floor.value,
        type: form.type.value,
        capacity: parseInt(form.capacity.value, 10),
        amenities,
        notes: form.notes.value.trim()
      };
      if (editingId) {
        updateRoom(editingId, data);
        showToast('Room updated successfully.', 'success');
      } else {
        addRoom(data);
        showToast('Room added successfully.', 'success');
      }
      bootstrap.Modal.getInstance(modalEl).hide();
      render();
    });

    render();
  }

  function roomOptions(floorValue = 'All', typeValue = 'All', includeRoomId = '') {
    return getRooms().filter(room => {
      const floorOK = floorValue === 'All' || room.floor === floorValue;
      const typeOK = typeValue === 'All' || room.type === typeValue;
      const statusOK = room.status === 'Available' || room.id === includeRoomId;
      return floorOK && typeOK && statusOK;
    });
  }

  function initAllocationPage() {
    const form = document.getElementById('allocationForm');
    const tableBody = document.getElementById('allocationTableBody');
    const search = document.getElementById('allocationSearch');
    const pagination = document.getElementById('allocationPagination');
    const availableRooms = document.getElementById('availableRooms');
    const floorPref = document.getElementById('floorPreference');
    const roomType = document.getElementById('roomType');
    const dateField = document.getElementById('checkInDate');
    const pageSize = 10;
    let currentPage = 1;
    let editingAllocationId = '';

    if (dateField) dateField.value = todayISO();

    function refreshAvailableRooms(includeRoomId = '') {
      const rooms = roomOptions(floorPref.value, roomType.value, includeRoomId);
      availableRooms.innerHTML = '<option value="">Select available room</option>' + rooms.map(room => `<option value="${room.id}">${room.roomNumber} — ${room.type} (${room.capacity} beds)</option>`).join('');
    }

    floorPref.addEventListener('change', () => refreshAvailableRooms(editingAllocationId ? getAllocations().find(a => a.id === editingAllocationId)?.roomId : ''));
    roomType.addEventListener('change', () => refreshAvailableRooms(editingAllocationId ? getAllocations().find(a => a.id === editingAllocationId)?.roomId : ''));

    document.getElementById('studentId').addEventListener('focus', event => {
      if (!event.target.value) event.target.value = generateStudentId();
    });

    function allocationRows() {
      const q = normalize(search.value);
      return getAllocations().filter(a => !q || normalize(`${a.publicStudentId} ${a.fullName} ${a.roomNo}`).includes(q));
    }

    function renderTable() {
      const rows = allocationRows();
      const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
      if (currentPage > totalPages) currentPage = totalPages;
      const slice = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize);
      tableBody.innerHTML = slice.map(a => `
        <tr>
          <td>${a.publicStudentId}</td><td>${a.fullName}</td><td>${a.roomNo}</td><td>${a.floor}</td>
          <td>${formatDate(a.checkInDate)}</td><td>${a.duration}</td><td>${statusBadge(a.status)}</td>
          <td class="table-actions">
            <button class="icon-btn" data-action="view-allocation" data-id="${a.id}" title="View"><i class="bi bi-eye"></i></button>
            <button class="icon-btn" data-action="edit-allocation" data-id="${a.id}" title="Edit"><i class="bi bi-pencil"></i></button>
            <button class="icon-btn danger" data-action="remove-allocation" data-id="${a.id}" title="Remove"><i class="bi bi-trash"></i></button>
          </td>
        </tr>
      `).join('') || '<tr><td colspan="8" class="text-center py-4 text-muted">No allocations found.</td></tr>';
      pagination.innerHTML = `<button class="btn btn-sm btn-outline-primary" ${currentPage === 1 ? 'disabled' : ''} data-page="prev">Prev</button><span>Page ${currentPage} of ${totalPages}</span><button class="btn btn-sm btn-outline-primary" ${currentPage === totalPages ? 'disabled' : ''} data-page="next">Next</button>`;
    }

    search.addEventListener('input', debounce(() => { currentPage = 1; renderTable(); }));
    pagination.addEventListener('click', event => {
      const btn = event.target.closest('button[data-page]');
      if (!btn) return;
      currentPage += btn.dataset.page === 'next' ? 1 : -1;
      renderTable();
    });

    tableBody.addEventListener('click', event => {
      const button = event.target.closest('button[data-action]');
      if (!button) return;
      const allocation = getAllocations().find(a => a.id === button.dataset.id);
      if (!allocation) return;
      const student = getStudents().find(s => s.id === allocation.studentId);
      if (button.dataset.action === 'remove-allocation') {
        if (confirm(`Remove allocation for ${allocation.fullName}?`)) {
          removeAllocation(allocation.id);
          showToast('Allocation removed.', 'warning');
          refreshAvailableRooms();
          renderTable();
        }
      } else if (button.dataset.action === 'edit-allocation') {
        editingAllocationId = allocation.id;
        form.studentId.value = allocation.publicStudentId;
        form.fullName.value = allocation.fullName;
        form.fatherName.value = student?.fatherName || '';
        form.cnic.value = student?.cnic || '';
        form.contact.value = student?.contact || '';
        form.email.value = student?.email || '';
        form.department.value = student?.department || '';
        form.semester.value = student?.semester || '';
        form.floorPreference.value = allocation.floor;
        form.roomType.value = getRooms().find(r => r.id === allocation.roomId)?.type || 'All';
        refreshAvailableRooms(allocation.roomId);
        form.availableRooms.value = allocation.roomId;
        form.checkInDate.value = allocation.checkInDate;
        form.duration.value = allocation.duration;
        form.emergencyName.value = student?.emergencyName || '';
        form.emergencyPhone.value = student?.emergencyPhone || '';
        form.querySelector('button[type="submit"]').innerHTML = '<i class="bi bi-save"></i> Update Allocation';
        showToast('Allocation loaded for editing.', 'info');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        document.getElementById('allocationDetailBody').innerHTML = `
          <p><strong>Student:</strong> ${allocation.fullName} (${allocation.publicStudentId})</p>
          <p><strong>Room:</strong> ${allocation.roomNo}, Floor ${allocation.floor}</p>
          <p><strong>Check-in:</strong> ${formatDate(allocation.checkInDate)}</p>
          <p><strong>Duration:</strong> ${allocation.duration}</p>
          <p><strong>Status:</strong> ${statusBadge(allocation.status)}</p>
        `;
        new bootstrap.Modal(document.getElementById('allocationDetailModal')).show();
      }
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!validateForm(form)) return;
      const selectedRoom = getRooms().find(room => room.id === form.availableRooms.value);
      if (!selectedRoom) {
        setFieldError(form.availableRooms, 'Please select an available room.');
        return;
      }
      const duration = form.duration.value;
      const checkInDate = form.checkInDate.value;
      const dueDate = addMonths(checkInDate, DurationMonths[duration] || 1);
      if (editingAllocationId) {
        const allocation = getAllocations().find(a => a.id === editingAllocationId);
        const studentData = {
          studentId: form.studentId.value.trim(), fullName: form.fullName.value.trim(), fatherName: form.fatherName.value.trim(),
          cnic: form.cnic.value.trim(), contact: form.contact.value.trim(), email: form.email.value.trim(), department: form.department.value,
          semester: form.semester.value, roomId: selectedRoom.id, roomNo: selectedRoom.roomNumber, checkInDate, duration,
          emergencyName: form.emergencyName.value.trim(), emergencyPhone: form.emergencyPhone.value.trim(), status: 'Active'
        };
        updateStudent(allocation.studentId, studentData);
        updateAllocation(editingAllocationId, {
          publicStudentId: studentData.studentId, fullName: studentData.fullName, roomId: selectedRoom.id, roomNo: selectedRoom.roomNumber,
          floor: selectedRoom.floor, checkInDate, duration, dueDate, status: 'Active'
        });
        editingAllocationId = '';
        form.querySelector('button[type="submit"]').innerHTML = '<i class="bi bi-check2-circle"></i> Confirm Allocation';
        showToast('Allocation updated successfully.', 'success');
      } else {
        const student = addStudent({
          studentId: form.studentId.value.trim(), fullName: form.fullName.value.trim(), fatherName: form.fatherName.value.trim(),
          cnic: form.cnic.value.trim(), contact: form.contact.value.trim(), email: form.email.value.trim(), department: form.department.value,
          semester: form.semester.value, roomId: selectedRoom.id, roomNo: selectedRoom.roomNumber, checkInDate, duration,
          emergencyName: form.emergencyName.value.trim(), emergencyPhone: form.emergencyPhone.value.trim(), status: 'Active',
          allocationHistory: [{ roomNo: selectedRoom.roomNumber, checkInDate, status: 'Active' }]
        });
        addAllocation({
          studentId: student.id, publicStudentId: student.studentId, fullName: student.fullName, roomId: selectedRoom.id,
          roomNo: selectedRoom.roomNumber, floor: selectedRoom.floor, checkInDate, dueDate, duration, status: 'Active'
        });
        showToast('Room allocated successfully.', 'success');
      }
      form.reset();
      form.checkInDate.value = todayISO();
      refreshAvailableRooms();
      renderTable();
    });

    document.getElementById('exportAllocationsBtn').addEventListener('click', () => {
      const rows = allocationRows().map(a => ({ StudentID: a.publicStudentId, Name: a.fullName, Room: a.roomNo, Floor: a.floor, CheckIn: a.checkInDate, Duration: a.duration, Status: a.status }));
      exportCSV('hostelpro_allocations.csv', rows);
    });

    refreshAvailableRooms();
    renderTable();
  }

  function checkoutRows() {
    const allocations = getAllocations();
    const students = getStudents();
    const today = todayISO();
    return getCheckouts().map(checkout => {
      const allocation = allocations.find(a => a.id === checkout.allocationId) || {};
      const student = students.find(s => s.id === checkout.studentId) || {};
      const daysOverdue = checkout.status === 'Checked Out' ? 0 : Math.max(0, daysBetween(checkout.dueDate, today));
      return { ...checkout, allocation, student, daysOverdue };
    });
  }

  function initCheckoutPage() {
    const tableBody = document.getElementById('checkoutTableBody');
    const search = document.getElementById('checkoutSearch');
    const filter = document.getElementById('checkoutFilter');
    const modalEl = document.getElementById('checkoutModal');
    const form = document.getElementById('checkoutForm');
    let currentAllocationId = '';

    function filteredRows() {
      const q = normalize(search.value);
      const f = filter.value;
      return checkoutRows().filter(row => {
        const searchOK = !q || normalize(`${row.student.fullName} ${row.allocation.roomNo} ${row.student.studentId}`).includes(q);
        const statusOK = f === 'All' || row.status === f;
        return searchOK && statusOK;
      });
    }

    function renderStats() {
      const rows = checkoutRows();
      const today = todayISO();
      document.getElementById('checkedOutToday').textContent = rows.filter(r => r.status === 'Checked Out' && r.processedAt === today).length;
      document.getElementById('pendingCheckouts').textContent = rows.filter(r => r.status === 'Pending Checkout').length;
      document.getElementById('thisMonthCheckouts').textContent = rows.filter(r => r.processedAt && r.processedAt.slice(0, 7) === today.slice(0, 7)).length;
      document.getElementById('feeDues').textContent = `Rs. ${rows.reduce((sum, r) => sum + Number(r.dues || 0), 0).toLocaleString()}`;
    }

    function renderTable() {
      const rows = filteredRows();
      tableBody.innerHTML = rows.map(row => {
        const rowClass = row.status !== 'Checked Out' && row.daysOverdue > 0 ? 'row-overdue' : (row.dueDate === todayISO() ? 'row-due-today' : '');
        const action = row.status === 'Checked Out' ? '<span class="text-muted">Completed</span>' : `<button class="btn btn-sm btn-primary" data-action="process" data-id="${row.allocationId}">Process Checkout</button>`;
        return `<tr class="${rowClass}">
          <td>${row.student.studentId || '-'}</td><td>${row.student.fullName || row.allocation.fullName || '-'}</td><td>${row.allocation.roomNo || '-'}</td>
          <td>${formatDate(row.allocation.checkInDate)}</td><td>${formatDate(row.dueDate)}</td><td>${row.daysOverdue}</td><td>${statusBadge(row.status)}</td><td>${action}</td>
        </tr>`;
      }).join('') || '<tr><td colspan="8" class="text-center py-4 text-muted">No checkout records found.</td></tr>';
      renderStats();
    }

    search.addEventListener('input', debounce(renderTable));
    filter.addEventListener('change', renderTable);

    function calculateDeposit() {
      const condition = form.roomCondition.value;
      const dues = Number(form.dues.value || 0);
      let deduction = dues;
      if (condition === 'Minor Damage') deduction += 3000;
      if (condition === 'Major Damage') deduction += 10000;
      const amount = Math.max(0, 20000 - deduction);
      form.depositReturn.value = amount;
      document.getElementById('depositText').textContent = `Rs. ${amount.toLocaleString()}`;
    }

    tableBody.addEventListener('click', event => {
      const button = event.target.closest('button[data-action="process"]');
      if (!button) return;
      currentAllocationId = button.dataset.id;
      const row = checkoutRows().find(r => r.allocationId === currentAllocationId);
      document.getElementById('checkoutSummary').innerHTML = `
        <div class="summary-card"><strong>${row.student.fullName}</strong><span>${row.student.studentId} • Room ${row.allocation.roomNo}</span><span>Check-in: ${formatDate(row.allocation.checkInDate)} | Due: ${formatDate(row.dueDate)}</span></div>`;
      form.reset();
      form.dueDate.value = row.dueDate;
      form.dues.value = row.dues || 0;
      calculateDeposit();
      new bootstrap.Modal(modalEl).show();
    });

    form.roomCondition.addEventListener('change', calculateDeposit);
    form.dues.addEventListener('input', calculateDeposit);

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!validateForm(form)) return;
      if (!form.finalClearance.checked) {
        showToast('Final clearance must be checked before completing checkout.', 'error');
        return;
      }
      processCheckout(currentAllocationId, {
        roomCondition: form.roomCondition.value,
        damageDescription: form.damageDescription.value.trim(),
        dues: Number(form.dues.value || 0),
        depositReturn: Number(form.depositReturn.value || 0),
        dueDate: form.dueDate.value,
        finalClearance: true
      });
      bootstrap.Modal.getInstance(modalEl).hide();
      showToast('Checkout completed and room is now available.', 'success');
      renderTable();
    });

    renderTable();
  }

  function studentRows() {
    const q = normalize(document.getElementById('studentSearch')?.value || '');
    const dept = document.getElementById('departmentFilter')?.value || 'All';
    const status = document.getElementById('studentStatusFilter')?.value || 'All';
    return getStudents().filter(student => {
      const searchOK = !q || normalize(`${student.studentId} ${student.fullName}`).includes(q);
      const deptOK = dept === 'All' || student.department === dept;
      const statusOK = status === 'All' || student.status === status;
      return searchOK && deptOK && statusOK;
    });
  }

  function initStudentsPage() {
    const tableBody = document.getElementById('studentsTableBody');
    const pagination = document.getElementById('studentsPagination');
    const totalBadge = document.getElementById('studentTotalBadge');
    const countText = document.getElementById('studentCountText');
    const form = document.getElementById('studentForm');
    const modalEl = document.getElementById('studentModal');
    const detailModal = document.getElementById('studentDetailModal');
    const pageSize = 10;
    let currentPage = 1;
    let editingId = '';

    function renderTable() {
      const rows = studentRows();
      const totalPages = Math.max(1, Math.ceil(rows.length / pageSize));
      if (currentPage > totalPages) currentPage = totalPages;
      const start = rows.length ? (currentPage - 1) * pageSize + 1 : 0;
      const end = Math.min(currentPage * pageSize, rows.length);
      totalBadge.textContent = `${getStudents().length} students`;
      countText.textContent = `Showing ${start}–${end} of ${rows.length} students`;
      tableBody.innerHTML = rows.slice((currentPage - 1) * pageSize, currentPage * pageSize).map(student => {
        const color = DepartmentColors[student.department] || '#64748B';
        return `<tr data-id="${student.id}">
          <td><span class="avatar-circle" style="background:${color}">${initials(student.fullName)}</span></td>
          <td>${student.studentId}</td><td>${student.fullName}</td><td>${student.department}</td><td>${student.semester}</td>
          <td>${student.roomNo || '-'}</td><td>${formatDate(student.checkInDate)}</td><td>${statusBadge(student.status)}</td>
          <td class="table-actions">
            <button class="icon-btn" data-action="view-student" data-id="${student.id}" title="View"><i class="bi bi-eye"></i></button>
            <button class="icon-btn" data-action="edit-student" data-id="${student.id}" title="Edit"><i class="bi bi-pencil"></i></button>
            <button class="icon-btn danger" data-action="delete-student" data-id="${student.id}" title="Delete"><i class="bi bi-trash"></i></button>
          </td>
        </tr>`;
      }).join('') || '<tr><td colspan="9" class="text-center py-4 text-muted">No students found.</td></tr>';
      pagination.innerHTML = `<button class="btn btn-sm btn-outline-primary" ${currentPage === 1 ? 'disabled' : ''} data-page="prev">Prev</button><span>Page ${currentPage} of ${totalPages}</span><button class="btn btn-sm btn-outline-primary" ${currentPage === totalPages ? 'disabled' : ''} data-page="next">Next</button>`;
    }

    ['studentSearch', 'departmentFilter', 'studentStatusFilter'].forEach(id => {
      const el = document.getElementById(id);
      if (!el) return;
      const handler = id === 'studentSearch' ? debounce(() => { currentPage = 1; renderTable(); }) : () => { currentPage = 1; renderTable(); };
      el.addEventListener(id === 'studentSearch' ? 'input' : 'change', handler);
    });

    pagination.addEventListener('click', event => {
      const btn = event.target.closest('button[data-page]');
      if (!btn) return;
      currentPage += btn.dataset.page === 'next' ? 1 : -1;
      renderTable();
    });

    document.getElementById('addStudentBtn').addEventListener('click', () => {
      editingId = '';
      form.reset();
      form.studentId.value = generateStudentId();
      document.getElementById('studentModalTitle').textContent = 'Add Student';
      new bootstrap.Modal(modalEl).show();
    });

    tableBody.addEventListener('click', event => {
      const button = event.target.closest('button[data-action]');
      const row = event.target.closest('tr[data-id]');
      const id = button?.dataset.id || row?.dataset.id;
      if (!id) return;
      const student = getStudents().find(s => s.id === id);
      if (!student) return;
      const action = button?.dataset.action || 'view-student';
      if (action === 'delete-student') {
        if (confirm(`Delete ${student.fullName} from directory?`)) {
          deleteStudent(id);
          showToast('Student deleted successfully.', 'warning');
          renderTable();
        }
      } else if (action === 'edit-student') {
        editingId = id;
        document.getElementById('studentModalTitle').textContent = 'Edit Student';
        ['studentId','fullName','fatherName','cnic','contact','email','department','semester','status'].forEach(name => { form[name].value = student[name] || ''; });
        new bootstrap.Modal(modalEl).show();
      } else {
        const history = (student.allocationHistory || []).map(item => `<li>Room ${item.roomNo} — ${formatDate(item.checkInDate)} — ${item.status}</li>`).join('') || '<li>No previous allocation history.</li>';
        document.getElementById('studentDetailBody').innerHTML = `
          <div class="detail-grid">
            <p><strong>ID:</strong> ${student.studentId}</p><p><strong>Name:</strong> ${student.fullName}</p>
            <p><strong>Father:</strong> ${student.fatherName || '-'}</p><p><strong>CNIC:</strong> ${student.cnic || '-'}</p>
            <p><strong>Contact:</strong> ${student.contact || '-'}</p><p><strong>Email:</strong> ${student.email || '-'}</p>
            <p><strong>Department:</strong> ${student.department}</p><p><strong>Semester:</strong> ${student.semester}</p>
            <p><strong>Room:</strong> ${student.roomNo || '-'}</p><p><strong>Status:</strong> ${statusBadge(student.status)}</p>
          </div><h6 class="mt-3">Allocation History</h6><ul>${history}</ul>`;
        new bootstrap.Modal(detailModal).show();
      }
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (!validateForm(form)) return;
      const data = {
        studentId: form.studentId.value.trim(), fullName: form.fullName.value.trim(), fatherName: form.fatherName.value.trim(),
        cnic: form.cnic.value.trim(), contact: form.contact.value.trim(), email: form.email.value.trim(), department: form.department.value,
        semester: form.semester.value, status: form.status.value, roomNo: editingId ? undefined : '-', checkInDate: editingId ? undefined : ''
      };
      Object.keys(data).forEach(key => data[key] === undefined && delete data[key]);
      if (editingId) {
        updateStudent(editingId, data);
        showToast('Student updated successfully.', 'success');
      } else {
        addStudent(data);
        showToast('Student added successfully.', 'success');
      }
      bootstrap.Modal.getInstance(modalEl).hide();
      renderTable();
    });

    document.getElementById('exportStudentsBtn').addEventListener('click', () => {
      const rows = studentRows().map(s => ({ StudentID: s.studentId, Name: s.fullName, Department: s.department, Semester: s.semester, Room: s.roomNo, CheckIn: s.checkInDate, Status: s.status }));
      exportCSV('hostelpro_students.csv', rows);
    });

    renderTable();
  }

  document.addEventListener('DOMContentLoaded', () => {
    seedData();
    initCommonUI();
    const page = document.body.dataset.page;
    if (page === 'dashboard') initDashboard();
    if (page === 'rooms') initRoomsPage();
    if (page === 'allocation') initAllocationPage();
    if (page === 'checkout') initCheckoutPage();
    if (page === 'students') initStudentsPage();
  });

  window.HostelPro = {
    getRooms, addRoom, updateRoom, deleteRoom,
    getStudents, addStudent, updateStudent, deleteStudent,
    getAllocations, addAllocation, updateAllocation, removeAllocation,
    getCheckouts, processCheckout,
    showToast, exportCSV, calculateStats, generateStudentId
  };
})();
