// Supabase Configuration
const SUPABASE_URL = 'https://shlfiplfqleqlswzkglx.supabase.co'; // GANTI INI!
const SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InNobGZpcGxmcWxlcWxzd3prZ2x4Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjQ3MzM2MDAsImV4cCI6MjA4MDMwOTYwMH0.IRxIAhRl7Lv11f7C4Gs77tbVULpCWeSQOsHCibCDXfQ'; // GANTI INI!

// Check if Supabase is loaded
if (!window.supabase) {
    console.error('❌ Supabase library tidak ter-load! Pastikan sudah tambahkan <script src="https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"></script>');
    alert('Error: Supabase library tidak ditemukan. Cek console untuk detail.');
}

// Initialize Supabase client
const supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

// Debug: Test connection
console.log('🔗 Supabase URL:', SUPABASE_URL);
console.log('✅ Supabase client initialized:', supabase ? 'Yes' : 'No');

// Global state
let currentUser = null;
let currentUserRole = null;
let selectedRating = 0;

// Initialize app
document.addEventListener('DOMContentLoaded', async () => {
    console.log('🚀 DOM loaded, initializing app...');
    
    // Check for existing session
    await checkSession();
    
    // Load data
    console.log('📦 Loading cars and drivers...');
    await loadCars();
    await loadDrivers();
    
    console.log('✅ Data loaded successfully');
    
    // Setup event listeners
    setupEventListeners();
    setupNavigation();
    setupModals();
    setupAdminTabs();
    
    console.log('✅ App initialized successfully');
});

// Check existing session
async function checkSession() {
    const { data: { user } } = await supabase.auth.getUser();
    
    if (user) {
        // Get user role
        const { data: profile } = await supabase
            .from('users')
            .select('*')
            .eq('id', user.id)
            .single();
        
        if (profile) {
            currentUser = profile;
            currentUserRole = profile.role;
            updateUIForLoggedInUser();
        }
    }
}

// Update UI for logged in user
function updateUIForLoggedInUser() {
    document.getElementById('loginBtn').style.display = 'none';
    document.getElementById('logoutBtn').style.display = 'block';
    document.getElementById('userDisplay').style.display = 'inline';
    document.getElementById('userDisplay').textContent = `Hi, ${currentUser.name}`;
    document.getElementById('ordersLink').style.display = 'block';
    
    if (currentUserRole === 'admin') {
        document.getElementById('admin').style.display = 'block';
        loadAdminData();
    }
}

// Setup event listeners
function setupEventListeners() {
    console.log('🎯 Setting up event listeners...');
    
    // Login/Register
    const loginBtn = document.getElementById('loginBtn');
    const logoutBtn = document.getElementById('logoutBtn');
    
    if (loginBtn) {
        loginBtn.addEventListener('click', () => {
            console.log('🔓 Login button clicked');
            document.getElementById('loginModal').style.display = 'block';
        });
    } else {
        console.error('❌ Login button not found!');
    }
    
    if (logoutBtn) {
        logoutBtn.addEventListener('click', logout);
    }
    
    document.getElementById('showRegister').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('loginModal').style.display = 'none';
        document.getElementById('registerModal').style.display = 'block';
    });
    
    document.getElementById('showLogin').addEventListener('click', (e) => {
        e.preventDefault();
        document.getElementById('registerModal').style.display = 'none';
        document.getElementById('loginModal').style.display = 'block';
    });
    
    // Forms
    document.getElementById('loginForm').addEventListener('submit', handleLogin);
    document.getElementById('registerForm').addEventListener('submit', handleRegister);
    document.getElementById('bookingForm').addEventListener('submit', handleBooking);
    document.getElementById('paymentForm').addEventListener('submit', handlePayment);
    document.getElementById('ratingForm').addEventListener('submit', handleRating);
    
    // Admin forms
    document.getElementById('addCarBtn').addEventListener('click', () => {
        document.getElementById('carFormTitle').textContent = 'Tambah Mobil';
        document.getElementById('carForm').reset();
        document.getElementById('carId').value = '';
        document.getElementById('carFormModal').style.display = 'block';
    });
    
    document.getElementById('addDriverBtn').addEventListener('click', () => {
        document.getElementById('driverFormTitle').textContent = 'Tambah Supir';
        document.getElementById('driverForm').reset();
        document.getElementById('driverId').value = '';
        document.getElementById('driverFormModal').style.display = 'block';
    });
    
    document.getElementById('carForm').addEventListener('submit', handleCarForm);
    document.getElementById('driverForm').addEventListener('submit', handleDriverForm);
    
    // Booking with driver checkbox
    document.getElementById('withDriver').addEventListener('change', (e) => {
        document.getElementById('driverSelection').style.display = e.target.checked ? 'block' : 'none';
        calculateBookingTotal();
    });
    
    // Date validation
    document.getElementById('bookingStartDate').addEventListener('change', (e) => {
        const startDate = e.target.value;
        const endDateInput = document.getElementById('bookingEndDate');
        
        // Set minimum end date to start date
        endDateInput.min = startDate;
        
        // If end date is before start date, reset it
        if (endDateInput.value && endDateInput.value < startDate) {
            endDateInput.value = '';
            alert('Tanggal selesai tidak boleh lebih awal dari tanggal mulai. Silakan pilih ulang tanggal selesai.');
        }
        
        calculateBookingTotal();
    });
    
    document.getElementById('bookingEndDate').addEventListener('change', (e) => {
        const startDate = document.getElementById('bookingStartDate').value;
        const endDate = e.target.value;
        
        // Validate end date
        if (startDate && endDate < startDate) {
            e.target.value = '';
            alert('Tanggal selesai tidak boleh lebih awal dari tanggal mulai!');
            return;
        }
        
        calculateBookingTotal();
    });
    
    document.getElementById('selectedDriver').addEventListener('change', calculateBookingTotal);
    
    // Login type tabs
    document.querySelectorAll('.tab-button').forEach(btn => {
        btn.addEventListener('click', (e) => {
            document.querySelectorAll('.tab-button').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
        });
    });
    
    // Star rating
    document.querySelectorAll('.star').forEach(star => {
        star.addEventListener('click', (e) => {
            selectedRating = parseInt(e.target.dataset.rating);
            document.getElementById('ratingValue').value = selectedRating;
            updateStarDisplay();
        });
    });
}

// Setup navigation
function setupNavigation() {
    document.querySelectorAll('.nav-link').forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            const target = e.target.getAttribute('href').substring(1);
            
            // Update active nav
            document.querySelectorAll('.nav-link').forEach(l => l.classList.remove('active'));
            e.target.classList.add('active');
            
            // Show/hide sections
            if (target === 'orders') {
                document.querySelectorAll('.section').forEach(s => s.style.display = 'none');
                document.getElementById('orders').style.display = 'block';
                loadUserOrders();
            } else {
                document.querySelectorAll('.section').forEach(s => s.style.display = 'none');
                if (target === 'home') {
                    document.getElementById('cars').style.display = 'block';
                    document.getElementById('drivers').style.display = 'block';
                } else {
                    document.getElementById(target).style.display = 'block';
                }
            }
            
            // Scroll to top
            window.scrollTo(0, 0);
        });
    });
}

// Setup modals
function setupModals() {
    document.querySelectorAll('.close').forEach(closeBtn => {
        closeBtn.addEventListener('click', function() {
            this.closest('.modal').style.display = 'none';
        });
    });
    
    window.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal')) {
            e.target.style.display = 'none';
        }
    });
}

// Setup admin tabs
function setupAdminTabs() {
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const tabName = e.target.dataset.tab;
            
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            
            document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
            document.getElementById(tabName).classList.add('active');
            
            if (tabName === 'orders-manage') {
                loadAllOrders();
            }
        });
    });
}

// Load cars
async function loadCars() {
    console.log('🚗 Loading cars...');
    
    const { data: cars, error } = await supabase
        .from('cars')
        .select('*')
        .eq('available', true);
    
    if (error) {
        console.error('❌ Error loading cars:', error);
        document.getElementById('carsList').innerHTML = 
            '<p style="text-align:center;color:red;">Error loading cars: ' + error.message + '</p>';
        return;
    }
    
    console.log('✅ Cars loaded:', cars.length);
    
    const carsList = document.getElementById('carsList');
    
    if (!cars || cars.length === 0) {
        carsList.innerHTML = '<p style="text-align:center;">Belum ada mobil tersedia</p>';
        return;
    }
    
    carsList.innerHTML = '';
    
    cars.forEach(car => {
        const card = createCarCard(car);
        carsList.appendChild(card);
    });
}

// Create car card
function createCarCard(car) {
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
        <img src="${car.image_url}" alt="${car.name}">
        <div class="card-body">
            <h3 class="card-title">${car.name}</h3>
            <p class="card-text">${car.brand} - ${car.year}</p>
            <p class="card-text">Plat: ${car.plate_number}</p>
            <p class="card-text">${car.description || ''}</p>
            <p class="card-price">Rp ${car.price_per_day.toLocaleString()}/hari</p>
            <button class="btn-primary" onclick="openBooking('${car.id}')">Booking</button>
        </div>
    `;
    return card;
}

// Load drivers
async function loadDrivers() {
    console.log('👨‍✈️ Loading drivers...');
    
    const { data: drivers, error } = await supabase
        .from('drivers')
        .select('*')
        .eq('available', true);
    
    if (error) {
        console.error('❌ Error loading drivers:', error);
        document.getElementById('driversList').innerHTML = 
            '<p style="text-align:center;color:red;">Error loading drivers: ' + error.message + '</p>';
        return;
    }
    
    console.log('✅ Drivers loaded:', drivers.length);
    
    const driversList = document.getElementById('driversList');
    
    if (!drivers || drivers.length === 0) {
        driversList.innerHTML = '<p style="text-align:center;">Belum ada supir tersedia</p>';
        return;
    }
    
    driversList.innerHTML = '';
    
    drivers.forEach(driver => {
        const card = createDriverCard(driver);
        driversList.appendChild(card);
    });
    
    // Update driver selection in booking
    const driverSelect = document.getElementById('selectedDriver');
    driverSelect.innerHTML = '<option value="">Pilih Supir</option>';
    drivers.forEach(driver => {
        const option = document.createElement('option');
        option.value = driver.id;
        option.textContent = `${driver.name} - Rp ${driver.price_per_day.toLocaleString()}/hari`;
        option.dataset.price = driver.price_per_day;
        driverSelect.appendChild(option);
    });
}

// Create driver card
function createDriverCard(driver) {
    const avgRating = driver.average_rating || 0;
    const card = document.createElement('div');
    card.className = 'card';
    card.innerHTML = `
        <img src="${driver.photo_url}" alt="${driver.name}">
        <div class="card-body">
            <h3 class="card-title">${driver.name}</h3>
            <p class="card-text">Pengalaman: ${driver.experience_years} tahun</p>
            <p class="card-text">Telepon: ${driver.phone}</p>
            <p class="card-rating">★ ${avgRating.toFixed(1)} (${driver.total_ratings || 0} rating)</p>
            <p class="card-text">${driver.description || ''}</p>
            <p class="card-price">Rp ${driver.price_per_day.toLocaleString()}/hari</p>
        </div>
    `;
    return card;
}

// Open booking modal
async function openBooking(carId) {
    if (!currentUser) {
        alert('Silakan login terlebih dahulu');
        document.getElementById('loginModal').style.display = 'block';
        return;
    }
    
    const { data: car } = await supabase
        .from('cars')
        .select('*')
        .eq('id', carId)
        .single();
    
    document.getElementById('bookingCarId').value = carId;
    document.getElementById('bookingCarInfo').innerHTML = `
        <h3>${car.name}</h3>
        <p>Harga: Rp ${car.price_per_day.toLocaleString()}/hari</p>
    `;
    
    // Set min date to today
    const today = new Date().toISOString().split('T')[0];
    const startDateInput = document.getElementById('bookingStartDate');
    const endDateInput = document.getElementById('bookingEndDate');
    
    startDateInput.min = today;
    endDateInput.min = today;
    startDateInput.value = '';
    endDateInput.value = '';
    
    // Reset form
    document.getElementById('withDriver').checked = false;
    document.getElementById('driverSelection').style.display = 'none';
    document.getElementById('bookingTotal').innerHTML = '';
    
    document.getElementById('bookingModal').style.display = 'block';
}

// Calculate booking total
async function calculateBookingTotal() {
    const carId = document.getElementById('bookingCarId').value;
    const startDate = new Date(document.getElementById('bookingStartDate').value);
    const endDate = new Date(document.getElementById('bookingEndDate').value);
    const withDriver = document.getElementById('withDriver').checked;
    const driverId = document.getElementById('selectedDriver').value;
    
    if (!startDate || !endDate) {
        document.getElementById('bookingTotal').innerHTML = '';
        return;
    }
    
    // Validate: end date must be >= start date
    if (endDate < startDate) {
        document.getElementById('bookingTotal').innerHTML = 
            '<p style="color:red;"><strong>Tanggal selesai tidak boleh lebih awal dari tanggal mulai!</strong></p>';
        return;
    }
    
    const days = Math.ceil((endDate - startDate) / (1000 * 60 * 60 * 24)) + 1;
    
    const { data: car } = await supabase
        .from('cars')
        .select('price_per_day')
        .eq('id', carId)
        .single();
    
    let total = car.price_per_day * days;
    let breakdown = `<p><strong>Mobil:</strong> Rp ${car.price_per_day.toLocaleString()} x ${days} hari = Rp ${(car.price_per_day * days).toLocaleString()}</p>`;
    
    if (withDriver && driverId) {
        const driverSelect = document.getElementById('selectedDriver');
        const driverPrice = parseInt(driverSelect.options[driverSelect.selectedIndex].dataset.price);
        breakdown += `<p><strong>Supir:</strong> Rp ${driverPrice.toLocaleString()} x ${days} hari = Rp ${(driverPrice * days).toLocaleString()}</p>`;
        total += driverPrice * days;
    }
    
    document.getElementById('bookingTotal').innerHTML = `
        <div style="border-top: 1px solid #ddd; margin-top: 15px; padding-top: 15px;">
            <p><strong>Durasi:</strong> ${days} hari</p>
            ${breakdown}
            <p style="font-size: 1.2rem; color: #3498db;"><strong>Total: Rp ${total.toLocaleString()}</strong></p>
        </div>
    `;
}

// Handle booking
async function handleBooking(e) {
    e.preventDefault();
    
    const carId = document.getElementById('bookingCarId').value;
    const startDate = document.getElementById('bookingStartDate').value;
    const endDate = document.getElementById('bookingEndDate').value;
    const withDriver = document.getElementById('withDriver').checked;
    const driverId = withDriver ? document.getElementById('selectedDriver').value : null;
    const notes = document.getElementById('bookingNotes').value;
    
    // Validate dates exist
    if (!startDate || !endDate) {
        alert('Silakan pilih tanggal mulai dan selesai!');
        return;
    }
    
    // Validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (start < today) {
        alert('Tanggal mulai tidak boleh kurang dari hari ini!');
        return;
    }
    
    if (end < start) {
        alert('Tanggal selesai tidak boleh lebih awal dari tanggal mulai!');
        return;
    }
    
    if (withDriver && !driverId) {
        alert('Silakan pilih supir');
        return;
    }
    
    const days = Math.ceil((end - start) / (1000 * 60 * 60 * 24)) + 1;
    
    console.log('📅 Booking dates:', { startDate, endDate, days });
    
    const { data: car } = await supabase
        .from('cars')
        .select('price_per_day')
        .eq('id', carId)
        .single();
    
    let totalPrice = car.price_per_day * days;
    
    if (driverId) {
        const { data: driver } = await supabase
            .from('drivers')
            .select('price_per_day')
            .eq('id', driverId)
            .single();
        totalPrice += driver.price_per_day * days;
    }
    
    const { data, error } = await supabase
        .from('orders')
        .insert([{
            user_id: currentUser.id,
            car_id: carId,
            driver_id: driverId,
            start_date: startDate,
            end_date: endDate,
            total_price: totalPrice,
            notes: notes,
            status: 'pending'
        }])
        .select();
    
    if (error) {
        console.error('❌ Booking error:', error);
        alert('Gagal membuat booking: ' + error.message);
        return;
    }
    
    console.log('✅ Booking created:', data[0]);
    
    alert('Booking berhasil! Silakan lakukan pembayaran.');
    document.getElementById('bookingModal').style.display = 'none';
    document.getElementById('bookingForm').reset();
    
    // Open payment modal
    openPayment(data[0].id);
}

// Load user orders
async function loadUserOrders() {
    const { data: orders, error } = await supabase
        .from('orders')
        .select(`
            *,
            cars (name, brand),
            drivers (name)
        `)
        .eq('user_id', currentUser.id)
        .order('created_at', { ascending: false });
    
    if (error) {
        console.error('Error loading orders:', error);
        return;
    }
    
    const ordersList = document.getElementById('ordersList');
    ordersList.innerHTML = '';
    
    if (orders.length === 0) {
        ordersList.innerHTML = '<p style="text-align:center;">Belum ada pesanan</p>';
        return;
    }
    
    orders.forEach(order => {
        const card = createOrderCard(order);
        ordersList.appendChild(card);
    });
}

// Create order card
function createOrderCard(order) {
    const card = document.createElement('div');
    card.className = 'order-card';
    
    const startDate = new Date(order.start_date).toLocaleDateString('id-ID');
    const endDate = new Date(order.end_date).toLocaleDateString('id-ID');
    const today = new Date();
    const orderEndDate = new Date(order.end_date);
    
    // Check if order is completed or past end date
    const isCompleted = order.status === 'completed' || orderEndDate < today;
    const hasDriver = order.driver_id !== null;
    const canRate = isCompleted && hasDriver && !order.driver_rated;
    
    let actions = '';
    if (order.status === 'pending') {
        actions = `<button class="btn-primary" onclick="openPayment('${order.id}')">Bayar</button>`;
    } else if (canRate) {
        actions = `<button class="btn-primary" onclick="openRating('${order.id}', '${order.driver_id}')">Beri Rating Supir</button>`;
    } else if (order.driver_rated) {
        actions = `<span style="color: #27ae60;">✓ Rating sudah diberikan</span>`;
    }
    
    card.innerHTML = `
        <div class="order-header">
            <div>
                <strong>Order #${order.id.substring(0, 8)}</strong>
                <p>${new Date(order.created_at).toLocaleString('id-ID')}</p>
            </div>
            <span class="order-status status-${order.status}">${order.status.toUpperCase()}</span>
        </div>
        <div class="order-body">
            <p><strong>Mobil:</strong> ${order.cars.name} (${order.cars.brand})</p>
            ${order.drivers ? `<p><strong>Supir:</strong> ${order.drivers.name}</p>` : '<p><em>Tanpa supir</em></p>'}
            <p><strong>Periode:</strong> ${startDate} - ${endDate}</p>
            <p><strong>Total:</strong> Rp ${order.total_price.toLocaleString()}</p>
            ${order.notes ? `<p><strong>Catatan:</strong> ${order.notes}</p>` : ''}
            <div style="margin-top: 15px;">
                ${actions}
            </div>
        </div>
    `;
    
    return card;
}

// Open payment modal
async function openPayment(orderId) {
    const { data: order } = await supabase
        .from('orders')
        .select(`
            *,
            cars (name),
            drivers (name)
        `)
        .eq('id', orderId)
        .single();
    
    document.getElementById('paymentOrderId').value = orderId;
    document.getElementById('paymentInfo').innerHTML = `
        <h3>Detail Pesanan</h3>
        <p><strong>Mobil:</strong> ${order.cars.name}</p>
        ${order.drivers ? `<p><strong>Supir:</strong> ${order.drivers.name}</p>` : ''}
        <p><strong>Total Pembayaran:</strong> Rp ${order.total_price.toLocaleString()}</p>
    `;
    
    document.getElementById('paymentModal').style.display = 'block';
}

// Handle payment
async function handlePayment(e) {
    e.preventDefault();
    
    const orderId = document.getElementById('paymentOrderId').value;
    const paymentMethod = document.getElementById('paymentMethod').value;
    
    const { error } = await supabase
        .from('orders')
        .update({
            status: 'paid',
            payment_method: paymentMethod,
            paid_at: new Date().toISOString()
        })
        .eq('id', orderId);
    
    if (error) {
        alert('Gagal melakukan pembayaran: ' + error.message);
        return;
    }
    
    alert('Pembayaran berhasil!');
    document.getElementById('paymentModal').style.display = 'none';
    document.getElementById('paymentForm').reset();
    loadUserOrders();
}

// Open rating modal
function openRating(orderId, driverId) {
    document.getElementById('ratingOrderId').value = orderId;
    document.getElementById('ratingDriverId').value = driverId;
    selectedRating = 0;
    document.getElementById('ratingValue').value = 0;
    updateStarDisplay();
    document.getElementById('ratingModal').style.display = 'block';
}

// Update star display
function updateStarDisplay() {
    document.querySelectorAll('.star').forEach((star, index) => {
        if (index < selectedRating) {
            star.classList.add('active');
            star.textContent = '★';
        } else {
            star.classList.remove('active');
            star.textContent = '☆';
        }
    });
}

// Handle rating
async function handleRating(e) {
    e.preventDefault();
    
    const orderId = document.getElementById('ratingOrderId').value;
    const driverId = document.getElementById('ratingDriverId').value;
    const rating = parseInt(document.getElementById('ratingValue').value);
    const comment = document.getElementById('ratingComment').value;
    
    if (rating === 0) {
        alert('Silakan pilih rating');
        return;
    }
    
    // Insert rating
    const { error: ratingError } = await supabase
        .from('ratings')
        .insert([{
            driver_id: driverId,
            user_id: currentUser.id,
            order_id: orderId,
            rating: rating,
            comment: comment
        }]);
    
    if (ratingError) {
        alert('Gagal memberikan rating: ' + ratingError.message);
        return;
    }
    
    // Update order
    await supabase
        .from('orders')
        .update({ driver_rated: true })
        .eq('id', orderId);
    
    // Update driver average rating
    await updateDriverRating(driverId);
    
    alert('Rating berhasil diberikan!');
    document.getElementById('ratingModal').style.display = 'none';
    document.getElementById('ratingForm').reset();
    loadUserOrders();
    loadDrivers();
}

// Update driver rating
async function updateDriverRating(driverId) {
    const { data: ratings } = await supabase
        .from('ratings')
        .select('rating')
        .eq('driver_id', driverId);
    
    if (ratings && ratings.length > 0) {
        const avgRating = ratings.reduce((sum, r) => sum + r.rating, 0) / ratings.length;
        
        await supabase
            .from('drivers')
            .update({
                average_rating: avgRating,
                total_ratings: ratings.length
            })
            .eq('id', driverId);
    }
}

// Handle login
async function handleLogin(e) {
    e.preventDefault();
    
    const email = document.getElementById('loginEmail').value;
    const password = document.getElementById('loginPassword').value;
    const loginType = document.querySelector('.tab-button.active').dataset.type;
    
    console.log('🔐 Attempting login...', { email, loginType });
    
    const { data, error } = await supabase.auth.signInWithPassword({
        email: email,
        password: password
    });
    
    if (error) {
        console.error('❌ Login error:', error);
        
        // Better error messages
        let errorMsg = 'Login gagal: ';
        if (error.message.includes('Invalid login credentials')) {
            errorMsg += 'Email atau password salah!';
        } else if (error.message.includes('Email not confirmed')) {
            errorMsg += 'Email belum dikonfirmasi. Cek inbox email Anda atau hubungi admin.';
        } else {
            errorMsg += error.message;
        }
        
        alert(errorMsg);
        return;
    }
    
    console.log('✅ Auth successful, checking user profile...');
    
    // Get user profile
    const { data: profile, error: profileError } = await supabase
        .from('users')
        .select('*')
        .eq('id', data.user.id)
        .single();
    
    if (profileError) {
        console.error('❌ Profile error:', profileError);
        alert('Gagal mengambil data profil: ' + profileError.message);
        await supabase.auth.signOut();
        return;
    }
    
    if (!profile) {
        console.error('❌ Profile not found');
        alert('Profil user tidak ditemukan. Silakan hubungi admin.');
        await supabase.auth.signOut();
        return;
    }
    
    console.log('✅ Profile loaded:', profile);
    
    if (profile.role !== loginType) {
        console.warn('⚠️ Role mismatch:', { expected: loginType, actual: profile.role });
        alert('Tipe login tidak sesuai. Anda login sebagai ' + profile.role);
        await supabase.auth.signOut();
        return;
    }
    
    currentUser = profile;
    currentUserRole = profile.role;
    
    document.getElementById('loginModal').style.display = 'none';
    document.getElementById('loginForm').reset();
    updateUIForLoggedInUser();
    
    console.log('✅ Login successful!');
    alert('Login berhasil! Selamat datang, ' + profile.name);
}

// Handle register
async function handleRegister(e) {
    e.preventDefault();
    
    const name = document.getElementById('registerName').value;
    const email = document.getElementById('registerEmail').value;
    const phone = document.getElementById('registerPhone').value;
    const password = document.getElementById('registerPassword').value;
    
    console.log('📝 Attempting registration...', { name, email, phone });
    
    // Sign up user
    const { data: authData, error: authError } = await supabase.auth.signUp({
        email: email,
        password: password,
        options: {
            data: {
                name: name,
                phone: phone
            }
        }
    });
    
    if (authError) {
        console.error('❌ Registration auth error:', authError);
        alert('Registrasi gagal: ' + authError.message);
        return;
    }
    
    console.log('✅ Auth registration successful:', authData);
    
    // Create user profile
    const { error: profileError } = await supabase
        .from('users')
        .insert([{
            id: authData.user.id,
            name: name,
            email: email,
            phone: phone,
            role: 'user'
        }]);
    
    if (profileError) {
        console.error('❌ Profile creation error:', profileError);
        alert('Gagal membuat profil: ' + profileError.message);
        return;
    }
    
    console.log('✅ Profile created successfully');
    
    // Check if email confirmation is required
    if (authData.user && !authData.user.confirmed_at && authData.user.confirmation_sent_at) {
        alert('Registrasi berhasil! Cek email Anda untuk konfirmasi akun.\n\nNOTE: Jika tidak ada email, silakan langsung login (konfirmasi email mungkin tidak diperlukan).');
    } else {
        alert('Registrasi berhasil! Silakan login.');
    }
    
    document.getElementById('registerModal').style.display = 'none';
    document.getElementById('registerForm').reset();
    document.getElementById('loginModal').style.display = 'block';
}

// Logout
async function logout() {
    await supabase.auth.signOut();
    currentUser = null;
    currentUserRole = null;
    
    document.getElementById('loginBtn').style.display = 'block';
    document.getElementById('logoutBtn').style.display = 'none';
    document.getElementById('userDisplay').style.display = 'none';
    document.getElementById('ordersLink').style.display = 'none';
    document.getElementById('admin').style.display = 'none';
    document.getElementById('orders').style.display = 'none';
    
    // Show home
    document.querySelectorAll('.section').forEach(s => s.style.display = 'none');
    document.getElementById('cars').style.display = 'block';
    document.getElementById('drivers').style.display = 'block';
    
    alert('Logout berhasil!');
}

// Admin functions
async function loadAdminData() {
    loadAdminCars();
    loadAdminDrivers();
}

async function loadAdminCars() {
    const { data: cars } = await supabase
        .from('cars')
        .select('*')
        .order('created_at', { ascending: false });
    
    const list = document.getElementById('adminCarsList');
    list.innerHTML = '';
    
    cars.forEach(car => {
        const item = document.createElement('div');
        item.className = 'admin-item';
        item.innerHTML = `
            <div class="admin-item-info">
                <h3>${car.name}</h3>
                <p>${car.brand} - ${car.year} | Plat: ${car.plate_number}</p>
                <p>Rp ${car.price_per_day.toLocaleString()}/hari | ${car.available ? 'Tersedia' : 'Tidak Tersedia'}</p>
            </div>
            <div class="admin-item-actions">
                <button class="btn-primary" onclick="editCar('${car.id}')">Edit</button>
                <button class="btn-danger" onclick="deleteCar('${car.id}')">Hapus</button>
            </div>
        `;
        list.appendChild(item);
    });
}

async function loadAdminDrivers() {
    const { data: drivers } = await supabase
        .from('drivers')
        .select('*')
        .order('created_at', { ascending: false });
    
    const list = document.getElementById('adminDriversList');
    list.innerHTML = '';
    
    drivers.forEach(driver => {
        const item = document.createElement('div');
        item.className = 'admin-item';
        item.innerHTML = `
            <div class="admin-item-info">
                <h3>${driver.name}</h3>
                <p>Pengalaman: ${driver.experience_years} tahun | ${driver.phone}</p>
                <p>Rp ${driver.price_per_day.toLocaleString()}/hari | ${driver.available ? 'Tersedia' : 'Tidak Tersedia'}</p>
                <p>Rating: ${(driver.average_rating || 0).toFixed(1)} (${driver.total_ratings || 0} rating)</p>
            </div>
            <div class="admin-item-actions">
                <button class="btn-primary" onclick="editDriver('${driver.id}')">Edit</button>
                <button class="btn-danger" onclick="deleteDriver('${driver.id}')">Hapus</button>
            </div>
        `;
        list.appendChild(item);
    });
}

async function loadAllOrders() {
    const { data: orders } = await supabase
        .from('orders')
        .select(`
            *,
            users (name, email),
            cars (name),
            drivers (name)
        `)
        .order('created_at', { ascending: false });
    
    const list = document.getElementById('adminOrdersList');
    list.innerHTML = '';
    
    orders.forEach(order => {
        const item = document.createElement('div');
        item.className = 'admin-item';
        item.innerHTML = `
            <div class="admin-item-info">
                <h3>Order #${order.id.substring(0, 8)}</h3>
                <p>Customer: ${order.users.name} (${order.users.email})</p>
                <p>Mobil: ${order.cars.name} ${order.drivers ? `| Supir: ${order.drivers.name}` : ''}</p>
                <p>Periode: ${new Date(order.start_date).toLocaleDateString('id-ID')} - ${new Date(order.end_date).toLocaleDateString('id-ID')}</p>
                <p>Total: Rp ${order.total_price.toLocaleString()} | Status: ${order.status}</p>
            </div>
            <div class="admin-item-actions">
                <select onchange="updateOrderStatus('${order.id}', this.value)">
                    <option value="">Update Status</option>
                    <option value="confirmed" ${order.status === 'confirmed' ? 'selected' : ''}>Confirmed</option>
                    <option value="completed" ${order.status === 'completed' ? 'selected' : ''}>Completed</option>
                    <option value="cancelled" ${order.status === 'cancelled' ? 'selected' : ''}>Cancelled</option>
                </select>
            </div>
        `;
        list.appendChild(item);
    });
}

async function updateOrderStatus(orderId, status) {
    if (!status) return;
    
    const { error } = await supabase
        .from('orders')
        .update({ status: status })
        .eq('id', orderId);
    
    if (error) {
        alert('Gagal update status: ' + error.message);
        return;
    }
    
    alert('Status berhasil diupdate!');
    loadAllOrders();
}

async function handleCarForm(e) {
    e.preventDefault();
    
    const carId = document.getElementById('carId').value;
    const carData = {
        name: document.getElementById('carName').value,
        brand: document.getElementById('carBrand').value,
        year: parseInt(document.getElementById('carYear').value),
        plate_number: document.getElementById('carPlate').value,
        price_per_day: parseInt(document.getElementById('carPrice').value),
        image_url: document.getElementById('carImage').value,
        description: document.getElementById('carDescription').value,
        available: document.getElementById('carAvailable').checked
    };
    
    let error;
    if (carId) {
        // Update
        ({ error } = await supabase
            .from('cars')
            .update(carData)
            .eq('id', carId));
    } else {
        // Insert
        ({ error } = await supabase
            .from('cars')
            .insert([carData]));
    }
    
    if (error) {
        alert('Gagal menyimpan mobil: ' + error.message);
        return;
    }
    
    alert('Mobil berhasil disimpan!');
    document.getElementById('carFormModal').style.display = 'none';
    document.getElementById('carForm').reset();
    loadAdminCars();
    loadCars();
}

async function handleDriverForm(e) {
    e.preventDefault();
    
    const driverId = document.getElementById('driverId').value;
    const driverData = {
        name: document.getElementById('driverName').value,
        phone: document.getElementById('driverPhone').value,
        experience_years: parseInt(document.getElementById('driverExperience').value),
        price_per_day: parseInt(document.getElementById('driverPrice').value),
        photo_url: document.getElementById('driverPhoto').value,
        description: document.getElementById('driverDescription').value,
        available: document.getElementById('driverAvailable').checked
    };
    
    let error;
    if (driverId) {
        // Update
        ({ error } = await supabase
            .from('drivers')
            .update(driverData)
            .eq('id', driverId));
    } else {
        // Insert
        ({ error } = await supabase
            .from('drivers')
            .insert([driverData]));
    }
    
    if (error) {
        alert('Gagal menyimpan supir: ' + error.message);
        return;
    }
    
    alert('Supir berhasil disimpan!');
    document.getElementById('driverFormModal').style.display = 'none';
    document.getElementById('driverForm').reset();
    loadAdminDrivers();
    loadDrivers();
}

async function editCar(carId) {
    const { data: car } = await supabase
        .from('cars')
        .select('*')
        .eq('id', carId)
        .single();
    
    document.getElementById('carFormTitle').textContent = 'Edit Mobil';
    document.getElementById('carId').value = car.id;
    document.getElementById('carName').value = car.name;
    document.getElementById('carBrand').value = car.brand;
    document.getElementById('carYear').value = car.year;
    document.getElementById('carPlate').value = car.plate_number;
    document.getElementById('carPrice').value = car.price_per_day;
    document.getElementById('carImage').value = car.image_url;
    document.getElementById('carDescription').value = car.description || '';
    document.getElementById('carAvailable').checked = car.available;
    
    document.getElementById('carFormModal').style.display = 'block';
}

async function deleteCar(carId) {
    if (!confirm('Apakah Anda yakin ingin menghapus mobil ini?')) return;
    
    const { error } = await supabase
        .from('cars')
        .delete()
        .eq('id', carId);
    
    if (error) {
        alert('Gagal menghapus mobil: ' + error.message);
        return;
    }
    
    alert('Mobil berhasil dihapus!');
    loadAdminCars();
    loadCars();
}

async function editDriver(driverId) {
    const { data: driver } = await supabase
        .from('drivers')
        .select('*')
        .eq('id', driverId)
        .single();
    
    document.getElementById('driverFormTitle').textContent = 'Edit Supir';
    document.getElementById('driverId').value = driver.id;
    document.getElementById('driverName').value = driver.name;
    document.getElementById('driverPhone').value = driver.phone;
    document.getElementById('driverExperience').value = driver.experience_years;
    document.getElementById('driverPrice').value = driver.price_per_day;
    document.getElementById('driverPhoto').value = driver.photo_url;
    document.getElementById('driverDescription').value = driver.description || '';
    document.getElementById('driverAvailable').checked = driver.available;
    
    document.getElementById('driverFormModal').style.display = 'block';
}

async function deleteDriver(driverId) {
    if (!confirm('Apakah Anda yakin ingin menghapus supir ini?')) return;
    
    const { error } = await supabase
        .from('drivers')
        .delete()
        .eq('id', driverId);
    
    if (error) {
        alert('Gagal menghapus supir: ' + error.message);
        return;
    }
    
    alert('Supir berhasil dihapus!');
    loadAdminDrivers();
    loadDrivers();
}