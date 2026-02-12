// Check if user is logged in
if (!localStorage.getItem('shelfsaverToken')) {
    window.location.href = 'login.html';
}

// Sample data for items
let items = [];

// Sample NGO data (replace with API call in production)
const ngoList = [
    { name: "City Food Bank", address: "123 Main St, New York, NY", lat: 40.7128, lng: -74.0060 },
    { name: "Community Kitchen", address: "456 Oak Ave, New York, NY", lat: 40.7306, lng: -73.9872 },
    { name: "Hope Pantry", address: "789 Pine Rd, New York, NY", lat: 40.7484, lng: -73.9857 }
];

// DOM elements
const addItemForm = document.getElementById('add-item-form');
const itemsTableBody = document.getElementById('itemsTableBody');
const searchBar = document.getElementById('searchBar');
const categoryFilter = document.getElementById('categoryFilter');
const totalItemsEl = document.getElementById('totalItems');
const expiringSoonEl = document.getElementById('expiringSoon');
const expiredItemsEl = document.getElementById('expiredItems');
const usedItemsEl = document.getElementById('usedItems');
const findNgoForm = document.getElementById('find-ngo-form');
const userLocationInput = document.getElementById('userLocation');
const useCurrentLocationBtn = document.getElementById('useCurrentLocation');
const ngoResults = document.getElementById('ngoResults');
const ngoListContainer = document.getElementById('ngoList');
const logoutBtn = document.getElementById('logout');
const useItemForm = document.getElementById('use-item-form');
const useItemModal = new bootstrap.Modal(document.getElementById('useItemModal'));
let chart;
let map;

// Handle logout
logoutBtn.addEventListener('click', (e) => {
    e.preventDefault();
    localStorage.removeItem('shelfsaverToken');
    window.location.href = 'login.html';
});

// Initialize Google Map
function initMap() {
    const defaultCenter = { lat: 40.7128, lng: -74.0060 }; // New York, NY
    map = new google.maps.Map(document.getElementById('map'), {
        center: defaultCenter,
        zoom: 12,
        styles: [
            { featureType: 'all', elementType: 'labels.text.fill', stylers: [{ color: '#333333' }] },
            { featureType: 'poi', elementType: 'geometry.fill', stylers: [{ color: '#28a745' }] }
        ]
    });
}

// Parse quantity (e.g., "1L" -> { value: 1, unit: "L" })
function parseQuantity(quantity) {
    const match = quantity.match(/^([\d.]+)(\w*)$/);
    if (!match) return null;
    return { value: parseFloat(match[1]), unit: match[2] || '' };
}

// Handle form submission for adding items
addItemForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const item = {
        id: Date.now(),
        name: document.getElementById('itemName').value,
        quantity: document.getElementById('itemQuantity').value,
        category: document.getElementById('itemCategory').value,
        expiry: new Date(document.getElementById('itemExpiry').value),
        image: null,
        used: false,
        remainingQuantity: null
    };

    const imageInput = document.getElementById('itemImage');
    if (imageInput.files[0]) {
        item.image = URL.createObjectURL(imageInput.files[0]);
        // Backend integration (uncomment when ready)
        /*
        const formData = new FormData();
        formData.append('image', imageInput.files[0]);
        const response = await fetch('/upload-image', {
            method: 'POST',
            body: formData
        });
        item.image = (await response.json()).imageUrl;
        */
    }

    items.push(item);
    addItemForm.reset();
    updateUI();
});

// Handle "Use Current Location" button
useCurrentLocationBtn.addEventListener('click', () => {
    if (navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
            (position) => {
                const { latitude, longitude } = position.coords;
                userLocationInput.value = `Lat: ${latitude.toFixed(4)}, Lng: ${longitude.toFixed(4)}`;
                if (map) {
                    map.setCenter({ lat: latitude, lng: longitude });
                }
            },
            (error) => {
                alert('Unable to get location. Please enter it manually.');
                console.error(error);
            }
        );
    } else {
        alert('Geolocation is not supported by your browser.');
    }
});

// Handle NGO search form submission
findNgoForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const location = userLocationInput.value.trim();
    if (!location) {
        alert('Please enter a location or use current location.');
        return;
    }

    const center = location.includes('Lat:') 
        ? { 
            lat: parseFloat(location.match(/Lat: ([\d.-]+)/)[1]), 
            lng: parseFloat(location.match(/Lng: ([\d.-]+)/)[1]) 
          } 
        : { lat: 40.7128, lng: -74.0060 };
    if (map) {
        map.setCenter(center);
    }

    ngoListContainer.innerHTML = '<h4>Nearby NGOs</h4>';
    ngoList.forEach(ngo => {
        const marker = new google.maps.Marker({
            position: { lat: ngo.lat, lng: ngo.lng },
            map: map,
            title: ngo.name,
            icon: { url: 'https://maps.google.com/mapfiles/ms/icons/green-dot.png' }
        });

        const infoWindow = new google.maps.InfoWindow({
            content: `
                <div style="font-family: Poppins, sans-serif;">
                    <h5>${ngo.name}</h5>
                    <p>${ngo.address}</p>
                    <a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ngo.address)}" 
                       target="_blank" style="color: #28a745; text-decoration: none;">
                        <i class="fas fa-map"></i> Get Directions
                    </a>
                </div>
            `
        });

        marker.addListener('click', () => {
            infoWindow.open(map, marker);
        });

        const ngoCard = `
            <div class="ngo-card card shadow-sm">
                <div class="card-body">
                    <h5 class="card-title">${ngo.name}</h5>
                    <p class="card-text">${ngo.address}</p>
                    <a href="https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(ngo.address)}" 
                       target="_blank" class="btn btn-success">
                        <i class="fas fa-map me-2"></i>Get Directions
                    </a>
                </div>
            </div>
        `;
        ngoListContainer.innerHTML += ngoCard;
    });
});

// Handle "Use Item" form submission
useItemForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const itemId = parseInt(document.getElementById('useItemId').value);
    const useType = document.querySelector('input[name="useType"]:checked').value;
    const item = items.find(i => i.id === itemId);

    if (useType === 'fully') {
        item.used = true;
    } else {
        const quantityUsed = document.getElementById('quantityUsed').value.trim();
        if (!quantityUsed) {
            alert('Please enter the quantity used.');
            return;
        }

        // Parse current and used quantities
        const currentQty = parseQuantity(item.remainingQuantity || item.quantity);
        const usedQty = parseQuantity(quantityUsed);
        if (!currentQty || !usedQty) {
            alert('Invalid quantity format.');
            return;
        }

        // Check unit compatibility
        if (currentQty.unit !== usedQty.unit) {
            alert('Please use the same unit (e.g., L, g) as the original quantity.');
            return;
        }

        // Calculate remaining quantity
        const remainingValue = currentQty.value - usedQty.value;
        if (remainingValue < 0) {
            alert('Used quantity cannot exceed current quantity.');
            return;
        }

        if (remainingValue === 0) {
            item.used = true;
        } else {
            item.remainingQuantity = `${remainingValue}${currentQty.unit}`;
            item.quantity = item.remainingQuantity; // Update displayed quantity
        }
    }

    useItemModal.hide();
    useItemForm.reset();
    document.getElementById('partialUseFields').style.display = 'none';
    updateUI();

    // Backend integration (uncomment when ready)
    /*
    fetch('/use-item', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ itemId, useType, quantityUsed })
    });
    */
});

// Toggle partial use fields and set placeholder
document.querySelectorAll('input[name="useType"]').forEach(radio => {
    radio.addEventListener('change', () => {
        const partialFields = document.getElementById('partialUseFields');
        const quantityUsedInput = document.getElementById('quantityUsed');
        const itemId = document.getElementById('useItemId').value;
        const item = items.find(i => i.id == parseInt(itemId));
        if (document.getElementById('usePartially').checked && item) {
            partialFields.style.display = 'block';
            quantityUsedInput.placeholder = `e.g., 0.5${(item.remainingQuantity || item.quantity).match(/\D+$/) || ''}`;
        } else {
            partialFields.style.display = 'none';
        }
    });
});

// Search and filter items
function filterItems() {
    const searchTerm = searchBar.value.toLowerCase();
    const category = categoryFilter.value;
    return items.filter(item => 
        !item.used &&
        item.name.toLowerCase().includes(searchTerm) &&
        (category === '' || item.category === category)
    );
}

// Update UI
function updateUI() {
    const today = new Date();
    let expiringSoonCount = 0;
    let expiredCount = 0;
    let usedCount = 0;
    let reuseAlerts = [];
    const filteredItems = filterItems();

    itemsTableBody.innerHTML = '';
    filteredItems.forEach(item => {
        const daysUntilExpiry = Math.ceil((item.expiry - today) / (1000 * 60 * 60 * 24));
        let status = 'Good';
        let rowClass = '';
        if (daysUntilExpiry <= 0) {
            status = 'Expired <i class="fas fa-exclamation-circle"></i>';
            rowClass = 'expired';
            expiredCount++;
        } else if (daysUntilExpiry <= 3) {
            status = 'Expiring Soon <i class="fas fa-exclamation-triangle"></i>';
            rowClass = 'expiring-soon';
            expiringSoonCount++;
        } else if (item.remainingQuantity && daysUntilExpiry <= 1) {
            status = 'Re-Use Soon <i class="fas fa-bell"></i>';
            rowClass = 'reuse-soon';
            reuseAlerts.push(item.name);
        }

        const row = `
            <tr class="${rowClass}">
                <td>${item.image ? `<img src="${item.image}" alt="${item.name}">` : 'No Image'}</td>
                <td>${item.name}</td>
                <td>${item.remainingQuantity || item.quantity}</td>
                <td>${item.category}</td>
                <td>${item.expiry.toISOString().split('T')[0]}</td>
                <td>${status}</td>
                <td>
                    <button class="btn btn-sm btn-outline-primary email-btn" data-id="${item.id}">
                        <i class="fas fa-envelope"></i> Remind
                    </button>
                    <button class="btn btn-sm btn-outline-success use-btn" data-id="${item.id}" data-bs-toggle="modal" data-bs-target="#useItemModal">
                        <i class="fas fa-utensils"></i> Use Item
                    </button>
                </td>
            </tr>
        `;
        itemsTableBody.innerHTML += row;
    });

    // Show re-use alerts
    if (reuseAlerts.length > 0) {
        alert(`Reminder: Re-use these items soon before they expire: ${reuseAlerts.join(', ')}`);
    }

    usedCount = items.filter(item => item.used).length;

    totalItemsEl.textContent = items.length;
    expiringSoonEl.textContent = expiringSoonCount;
    expiredItemsEl.textContent = expiredCount;
    usedItemsEl.textContent = usedCount;

    if (chart) chart.destroy();
    const ctx = document.getElementById('statusChart').getContext('2d');
    chart = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: ['Total Items', 'Expiring Soon', 'Expired', 'Used'],
            datasets: [{
                data: [items.length, expiringSoonCount, expiredCount, usedCount],
                backgroundColor: ['#28a745', '#ffc107', '#dc3545', '#17a2b8'],
                borderColor: ['#ffffff', '#ffffff', '#ffffff', '#ffffff'],
                borderWidth: 1
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: { 
                    position: 'top',
                    labels: { font: { size: 10 } }
                },
                title: { 
                    display: true, 
                    text: 'Item Status Overview',
                    font: { size: 14 }
                }
            }
        }
    });

    document.querySelectorAll('.email-btn').forEach(btn => {
        btn.addEventListener('click', async () => {
            const itemId = btn.dataset.id;
            const item = items.find(i => i.id == itemId);
            alert(`Reminder email sent for ${item.name}!`);
            // Backend integration (uncomment when ready)
            /*
            await fetch('/send-email', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ itemId: item.id, itemName: item.name })
            });
            */
        });
    });

    document.querySelectorAll('.use-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            const itemId = btn.dataset.id;
            document.getElementById('useItemId').value = itemId;
            // Trigger change event to update placeholder
            document.getElementById('useFully').checked = true;
            document.getElementById('partialUseFields').style.display = 'none';
        });
    });
}

searchBar.addEventListener('input', updateUI);
categoryFilter.addEventListener('change', updateUI);

// Initial UI update
updateUI();