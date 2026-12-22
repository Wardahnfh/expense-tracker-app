/**
 * ========================================================
 * Expense Tracker App — main.js
 * ========================================================
 * Tulis seluruh kode JavaScript kamu di sini.
 */
const STORAGE_KEY = 'EXPENSE_TRACKER_TRANSACTIONS';
const TRANSACTION_UPDATED_EVENT = 'transaction:updated';

// TODO [Basic] Buat variabel array untuk menyimpan semua data transaksi, contoh: let transactions = []
let transactions = [];

// Status aplikasi
let editingId = null; // null = mode "Tambah", berisi id = mode "Edit"
let searchKeyword = ''; // kata kunci pencarian saat ini

// TODO [Basic] Buat fungsi untuk menghasilkan ID unik secara otomatis, contoh: gunakan +new Date()
function generateID() {
    return +new Date();
}

/**
 * ========================================================
 * Kriteria 1: Memanipulasi DOM untuk Form dan Daftar Transaksi
 * ========================================================
 */
// TODO [Basic] Ambil elemen kontainer incomeList dan expenseList dari DOM
const incomeList = document.getElementById('incomeList');
const expenseList = document.getElementById('expenseList');
/**
 * TODO [Basic]:
 * Buat fungsi untuk menampilkan (render) semua transaksi ke layar:
 *  - Kosongkan kontainer terlebih dahulu sebelum mengisi ulang
 *  - Gunakan perulangan, buat setiap elemen kartu dengan document.createElement()
 *  - Pastikan setiap elemen memiliki atribut data-testid yang sesuai (lihat panduan di rubrik)
 *  - Masukkan kartu ke kontainer yang tepat: income → incomeList, expense → expenseList
 */
// Elemen form tambah/edit transaksi
const transactionForm = document.getElementById('transactionForm');
const titleInput = document.getElementById('transactionFormTitleInput');
const amountInput = document.getElementById('transactionFormAmountInput');
const dateInput = document.getElementById('transactionFormDateInput');
const typeSelect = document.getElementById('transactionFormTypeSelect');
const submitButton = document.querySelector('[data-testid="transactionFormSubmitButton"]');

// Elemen form pencarian
const searchForm = document.getElementById('searchTransactionForm');
const searchInput = document.getElementById('searchTransactionFormTitleInput');

// Elemen dasbor (di HTML tidak punya id, jadi diambil lewat class)
const balanceElement = document.querySelector('.tracker-summary__balance-amount');
const incomeTotalElement = document.querySelector('.tracker-summary__stat-amount--income');
const expenseTotalElement = document.querySelector('.tracker-summary__stat-amount--expense');

// Format angka menjadi Rupiah, contoh: 5000000 -> "Rp 5.000.000"
function formatRupiah(number) {
  return `Rp ${Number(number).toLocaleString('id-ID')}`;
}

// Ambil tanggal hari ini dengan format YYYY-MM-DD (sesuai input type="date")
function getTodayString() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${now.getFullYear()}-${month}-${day}`;
}

// Membuat satu elemen tombol aksi pada kartu
function createActionButton(label, testId, onClick) {
  const button = document.createElement('button');
  button.type = 'button';
  button.classList.add('tracker-transaction-item__btn');
  button.setAttribute('data-testid', testId);
  button.textContent = label;
  button.addEventListener('click', onClick);
  return button;
}

// Membuat satu kartu transaksi
function createTransactionItem(transaction) {
  const { id, title, amount, date, type } = transaction;

  const item = document.createElement('div');
  item.classList.add('tracker-transaction-item');
  item.setAttribute('data-testid', 'transactionItem');
  item.setAttribute('data-transactionid', id);

  // Ikon
  const icon = document.createElement('div');
  icon.classList.add(
    'tracker-transaction-item__icon',
    `tracker-transaction-item__icon--${type}`
  );
  icon.textContent = type === 'income' ? '💰' : '💸';

  // Judul + tanggal
  const detail = document.createElement('div');
  detail.classList.add('tracker-transaction-item__detail');

  const itemTitle = document.createElement('h3');
  itemTitle.classList.add('tracker-transaction-item__title');
  itemTitle.setAttribute('data-testid', 'transactionItemTitle');
  itemTitle.textContent = title;

  const itemDate = document.createElement('p');
  itemDate.classList.add('tracker-transaction-item__date');
  itemDate.setAttribute('data-testid', 'transactionItemDate');
  itemDate.textContent = `Tanggal: ${date}`;

  const itemType = document.createElement('p');
  itemType.classList.add('tracker-transaction-item__date');
  itemType.setAttribute('data-testid', 'transactionItemType');
  itemType.textContent = `Tipe: ${type === 'income' ? 'Pemasukan' : 'Pengeluaran'}`;

  detail.append(itemTitle, itemDate, itemType);

  // Nominal + tombol aksi
  const right = document.createElement('div');
  right.classList.add('tracker-transaction-item__right');

  const itemAmount = document.createElement('p');
  itemAmount.classList.add(
    'tracker-transaction-item__amount',
    `tracker-transaction-item__amount--${type}`
  );
  itemAmount.setAttribute('data-testid', 'transactionItemAmount');
  itemAmount.textContent = `Nominal: Rp${amount}`;

  const actions = document.createElement('div');
  actions.classList.add('tracker-transaction-item__actions');

  const toggleButton = createActionButton(
    'Ubah Tipe',
    'transactionItemEditTypeButton',
    () => toggleTransactionType(id)
  );
  const editButton = createActionButton(
    'Edit',
    'transactionItemEditButton',
    () => startEditTransaction(id)
  );
  const deleteButton = createActionButton(
    'Hapus',
    'transactionItemDeleteButton',
    () => deleteTransaction(id)
  );

  actions.append(toggleButton, editButton, deleteButton);
  right.append(itemAmount, actions);

  item.append(icon, detail, right);
  return item;
}

// Render semua transaksi ke layar
function renderTransactions() {
  // Kosongkan kontainer terlebih dahulu
  incomeList.innerHTML = '';
  expenseList.innerHTML = '';

  // Pencarian: kalau kata kunci kosong, includes('') bernilai true -> semua transaksi tampil
  const keyword = searchKeyword.trim().toLowerCase();
  const visibleTransactions = transactions.filter((transaction) =>
    transaction.title.toLowerCase().includes(keyword)
  );

  for (const transaction of visibleTransactions) {
    const item = createTransactionItem(transaction);

    if (transaction.type === 'income') {
      incomeList.appendChild(item);
    } else if (transaction.type === 'expense') {
      expenseList.appendChild(item);
    }
  }
}

// TODO [Basic] Tambahkan event listener 'submit' pada form, panggil e.preventDefault() di dalamnya
// TODO [Basic] Di dalam handler submit, ambil nilai input lalu tambahkan sebagai objek transaksi baru ke array
transactionForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const title = titleInput.value;
  const amount = Number(amountInput.value);
  const date = dateInput.value || getTodayString();
  const type = typeSelect.value;

  if (!validateInput(title, amount)) return;

  if (editingId !== null) {
    // TODO [Skilled]: mode Edit -> perbarui transaksi yang sudah ada
    const target = transactions.find((transaction) => transaction.id === editingId);
    if (target) {
      target.title = title.trim();
      target.amount = amount;
      target.date = date;
      target.type = type;
    }
  } else {
    // Mode Tambah -> buat objek transaksi baru
    transactions.push({
      id: generateID(),
      title: title.trim(),
      amount,
      date,
      type,
    });
  }

  resetFormToAddMode();
  saveTransactions();
  notifyTransactionUpdated();
});

/**
 * TODO [Skilled]:
 * Tambahkan validasi input sebelum menyimpan data:
 *  - Tampilkan alert() dan hentikan proses jika judul kosong
 *  - Tampilkan alert() dan hentikan proses jika nominal kurang dari 1
 */
function validateInput(title, amount) {
  if (title.trim() === '') {
    alert('Keterangan transaksi tidak boleh kosong!');
    return false;
  }
  if (Number.isNaN(amount) || amount < 1) {
    alert('Nominal harus lebih dari atau sama dengan 1!');
    return false;
  }
  return true;
}

// Mengembalikan form ke mode "Tambah"
function resetFormToAddMode() {
  editingId = null;
  transactionForm.reset();
  typeSelect.value = 'income';
  submitButton.textContent = 'Simpan';
}

/**
 * TODO [Advanced]:
 * Setiap kali data transaksi berubah, perbarui Panel Dasbor:
 *  - Hitung total pemasukan, total pengeluaran, dan saldo (pemasukan - pengeluaran)
 *  - Tampilkan hasilnya ke elemen yang sesuai di HTML
 */
function updateDashboard() {
  let totalIncome = 0;
  let totalExpense = 0;

  for (const transaction of transactions) {
    if (transaction.type === 'income') {
      totalIncome += transaction.amount;
    } else if (transaction.type === 'expense') {
      totalExpense += transaction.amount;
    }
  }

  const balance = totalIncome - totalExpense;

  incomeTotalElement.textContent = formatRupiah(totalIncome);
  expenseTotalElement.textContent = formatRupiah(totalExpense);
  balanceElement.textContent = formatRupiah(balance);
}

/**
 * ========================================================
 * Kriteria 2: Mengelola Penyimpanan Data (Web Storage API)
 * ========================================================
 */
/**
 * TODO [Basic]:
 * Data transaksi disimpan ke localStorage menggunakan JSON.stringify(), dan dimuat kembali saat halaman dibuka menggunakan JSON.parse().
 *  - Tombol "Hapus" berfungsi: transaksi yang dihapus langsung hilang dari layar dan dari localStorage.
 */
// Simpan ke localStorage dengan JSON.stringify()
function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

// Muat dari localStorage dengan JSON.parse()
function loadTransactions() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (!stored) return;

  try {
    const parsed = JSON.parse(stored);
    if (Array.isArray(parsed)) {
      transactions = parsed;
    }
  } catch (error) {
    // Data rusak: abaikan dan mulai dari array kosong
    transactions = [];
  }
}

// Tombol "Hapus": hilang dari layar dan dari localStorage
function deleteTransaction(id) {
  transactions = transactions.filter((transaction) => transaction.id !== id);

  // Kalau yang dihapus sedang diedit, kembalikan form ke mode Tambah
  if (editingId === id) {
    resetFormToAddMode();
  }

  saveTransactions();
  notifyTransactionUpdated();
}

/**
 * TODO [Skilled]:
 * Tombol "Edit" berfungsi: saat ditekan, formulir (#transactionForm) secara otomatis terisi dengan data transaksi yang dipilih.
 *  - Pengguna dapat mengubah data lalu menyimpan perubahan.
 *  - Formulir kembali ke mode "Tambah" setelah pembaruan selesai.
 */
function startEditTransaction(id) {
  const target = transactions.find((transaction) => transaction.id === id);
  if (!target) return;

  editingId = id;
  titleInput.value = target.title;
  amountInput.value = target.amount;
  dateInput.value = target.date;
  typeSelect.value = target.type;
  submitButton.textContent = 'Simpan Perubahan';

  transactionForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
  titleInput.focus();
}

/**
 * TODO [Advanced]:
 * Gunakan Custom Event sebagai penghubung antara perubahan data dan pembaruan tampilan:
 *  - Kirim sinyal dengan document.dispatchEvent(new Event('transaction:updated')) setiap kali data berubah
 *  - Pasang satu listener untuk event tersebut yang memanggil fungsi render dan update dasbor
 */
function notifyTransactionUpdated() {
  document.dispatchEvent(new Event(TRANSACTION_UPDATED_EVENT));
}

// Satu listener yang memperbarui tampilan dan dasbor
document.addEventListener(TRANSACTION_UPDATED_EVENT, () => {
  renderTransactions();
  updateDashboard();
});

/**
 * ========================================================
 * Kriteria 3: Fitur Interaktif (Pindah Kategori dan Pencarian)
 * ========================================================
 */
/**
 * TODO [Basic]:
 * Tambahkan tombol "Ubah Tipe" pada setiap kartu transaksi:
 *  - Saat diklik, ubah tipe transaksi: 'income' → 'expense' atau 'expense' → 'income'
 *  - Simpan perubahan ke localStorage dan perbarui tampilan
 */
function toggleTransactionType(id) {
  const target = transactions.find((transaction) => transaction.id === id);
  if (!target) return;

  target.type = target.type === 'income' ? 'expense' : 'income';

  saveTransactions();
  notifyTransactionUpdated();
}

/**
 * TODO [Skilled]:
 * Tambahkan event listener 'input' pada kolom pencarian:
 *  - Filter array transaksi berdasarkan kecocokan kata kunci dengan judul transaksi
 *  - Tampilkan hanya transaksi yang judulnya mengandung kata kunci tersebut
 */
searchInput.addEventListener('input', () => {
  searchKeyword = searchInput.value;
  renderTransactions();
});

// Tombol "Cari" (submit) juga bekerja tanpa reload halaman
searchForm.addEventListener('submit', (e) => {
  e.preventDefault();
  searchKeyword = searchInput.value;
  renderTransactions();
});

/**
 * TODO [Advanced]:
 * Pastikan fitur pencarian berjalan dengan baik di semua kondisi:
 *  - Saat kolom pencarian dikosongkan, tampilkan kembali seluruh daftar transaksi
 */
loadTransactions();
notifyTransactionUpdated();