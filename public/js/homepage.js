  (function () {
    const scriptEl = document.currentScript;
    const pageData = JSON.parse(scriptEl?.dataset.page || '{"user":null,"produk":[]}');

    const API = '/api/produk';

    const modalEl = document.getElementById('modalProduk');
    const formProduk = document.getElementById('formProduk');
    const judulModal = document.getElementById('judulModal');
    const btnSimpan = document.getElementById('btnSimpan');

    let produkEditId = null;

    // Buka modal lewat JavaScript
    function bukaModal() {
      bootstrap.Modal.getOrCreateInstance(modalEl).show();
    }

    // Form tambah
    function formTambah() {
      produkEditId = null;
      formProduk.reset();
      judulModal.textContent = 'Tambah Produk';
      bukaModal();
    }

    // Form edit: isi form dari data-* tombol
    function formEdit(btn) {
      produkEditId = btn.dataset.id;
      judulModal.textContent = 'Edit Produk';

      const f = formProduk.elements;
      f.nama.value = btn.dataset.nama;
      f.kategori.value = btn.dataset.kategori;
      f.harga.value = btn.dataset.harga;
      f.ukuran.value = btn.dataset.ukuran;
      f.stok.value = btn.dataset.stok;
      f.gambar.value = btn.dataset.gambar;
      f.label.value = btn.dataset.label;

      bukaModal();
    }

    // Simpan (POST) atau update (PUT)
    async function kirimProduk(e) {
      e.preventDefault();

      const data = Object.fromEntries(new FormData(formProduk).entries());

      data.harga = Number(data.harga);
      data.stok = Number(data.stok);
      data.ukuran = data.ukuran
        .split(',')
        .map(item => item.trim())
        .filter(Boolean);

      const isEdit = Boolean(produkEditId);
      const url = isEdit ? `${API}/${encodeURIComponent(produkEditId)}` : API;
      const method = isEdit ? 'PUT' : 'POST';

      btnSimpan.disabled = true;
      btnSimpan.textContent = 'Menyimpan...';

      try {
        const response = await fetch(url, {
          method,
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });

        const hasil = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(hasil.message || 'Gagal menyimpan produk');
        }

        alert(isEdit ? 'Produk berhasil diperbarui!' : 'Produk berhasil ditambahkan!');
        location.reload();

      } catch (error) {
        alert(error.message);
        btnSimpan.disabled = false;
        btnSimpan.textContent = 'Simpan';
      }
    }

    // Hapus produk
    async function hapusProduk(id) {
      if (!confirm('Apakah kamu yakin ingin menghapus produk ini?')) return;

      try {
        const response = await fetch(`${API}/${encodeURIComponent(id)}`, {
          method: 'DELETE'
        });

        const hasil = await response.json().catch(() => ({}));

        if (!response.ok) {
          throw new Error(hasil.message || 'Gagal menghapus produk');
        }

        alert('Produk berhasil dihapus!');
        location.reload();

      } catch (error) {
        alert(error.message);
      }
    }

    // Event delegation: satu listener untuk semua tombol
    document.addEventListener('click', function (e) {
      if (e.target.closest('.btn-tambah')) {
        formTambah();
        return;
      }

      const btnEdit = e.target.closest('.btn-edit');
      if (btnEdit) {
        formEdit(btnEdit);
        return;
      }

      const btnHapus = e.target.closest('.btn-hapus');
      if (btnHapus) {
        hapusProduk(btnHapus.dataset.id);
      }
    });

    formProduk.addEventListener('submit', kirimProduk);

    // [KOMENTAR] Komentar per produk
    const modalKomentarEl = document.getElementById('modalKomentar');
    const judulKomentar = document.getElementById('judulKomentar');
    const formKomentar = document.getElementById('formKomentar');
    const daftarKomentar = document.getElementById('daftarKomentar');
    const btnKirimKomentar = document.getElementById('btnKirimKomentar');

    let komentarProdukId = null;

    // Akun yang sedang login (hanya id dan role) untuk menentukan siapa yang boleh menghapus
    const penggunaLogin = pageData.user;

    // Tombol Hapus hanya untuk admin atau pemilik komentar. Server tetap memeriksa ulang
    function bolehHapusKomentar(k) {
      if (!penggunaLogin) return false;
      if (penggunaLogin.role === 'admin') return true;
      return k.user_id !== null && k.user_id === penggunaLogin.id;
    }

    // Render satu komentar (pakai textContent agar aman dari XSS)
    function buatItemKomentar(k) {
      const item = document.createElement('div');
      item.className = 'border rounded p-2 small';

      const rating = document.createElement('div');
      rating.className = 'small text-warning mb-1';
      rating.textContent = '★'.repeat(k.rating) + '☆'.repeat(5 - k.rating);
      
      const header = document.createElement('div');
      header.className = 'd-flex justify-content-between align-items-start';

      const info = document.createElement('div');
      const waktu = document.createElement('span');
      waktu.className = 'text-muted';
      waktu.textContent = new Date(k.createdAt).toLocaleString('id-ID');
      info.appendChild(waktu);

      const btnHapus = document.createElement('button');
      btnHapus.type = 'button';
      btnHapus.className = 'btn btn-link btn-sm text-danger p-0 btn-hapus-komentar';
      btnHapus.dataset.id = k.id;
      btnHapus.textContent = 'Hapus';

      header.appendChild(info);
      if (bolehHapusKomentar(k)) header.appendChild(btnHapus);

      const isi = document.createElement('div');
      isi.className = 'mt-1';
      isi.style.whiteSpace = 'pre-wrap';
      isi.textContent = k.isi;

      item.appendChild(rating);
      item.appendChild(header);
      item.appendChild(isi);
      return item;
    }

    function tampilPesanKomentar(teks) {
      daftarKomentar.innerHTML = '';
      const p = document.createElement('p');
      p.className = 'text-muted small mb-0';
      p.textContent = teks;
      daftarKomentar.appendChild(p);
    }

    // Ambil komentar dari GET /api/produk/:id/komentar
    async function muatKomentar() {
      tampilPesanKomentar('Memuat komentar...');
      try {
        const response = await fetch(`${API}/${encodeURIComponent(komentarProdukId)}/komentar`);
        const hasil = await response.json();
        if (!response.ok) throw new Error(hasil.message || 'Gagal memuat komentar');

        if (hasil.length === 0) {
          tampilPesanKomentar('Belum ada komentar. Jadilah yang pertama!');
          return;
        }
        daftarKomentar.innerHTML = '';
        hasil.forEach((k) => daftarKomentar.appendChild(buatItemKomentar(k)));
      } catch (error) {
        tampilPesanKomentar(error.message);
      }
    }

    function bukaKomentar(btn) {
      komentarProdukId = btn.dataset.id;
      judulKomentar.textContent = 'Komentar: ' + btn.dataset.nama;
      if (formKomentar) formKomentar.reset();
      bootstrap.Modal.getOrCreateInstance(modalKomentarEl).show();
      muatKomentar();
    }

    // Kirim komentar lewat POST /api/produk/:id/komentar
    async function kirimKomentar(e) {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(formKomentar).entries());

      btnKirimKomentar.disabled = true;
      btnKirimKomentar.textContent = 'Mengirim...';

      try {
        const response = await fetch(`${API}/${encodeURIComponent(komentarProdukId)}/komentar`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(data)
        });
        const hasil = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(hasil.message || 'Gagal menambahkan komentar');

        formKomentar.reset();
        await muatKomentar();
      } catch (error) {
        alert(error.message);
      } finally {
        btnKirimKomentar.disabled = false;
        btnKirimKomentar.textContent = 'Kirim';
      }
    }

    // Hapus komentar lewat DELETE /api/komentar/:id
    async function hapusKomentar(id) {
      if (!confirm('Hapus komentar ini?')) return;
      try {
        const response = await fetch(`/api/komentar/${encodeURIComponent(id)}`, { method: 'DELETE' });
        const hasil = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(hasil.message || 'Gagal menghapus komentar');
        await muatKomentar();
      } catch (error) {
        alert(error.message);
      }
    }

    // Form komentar hanya ada jika pengunjung sudah login
    if (formKomentar) formKomentar.addEventListener('submit', kirimKomentar);

    document.addEventListener('click', function (e) {
      const btnKomentar = e.target.closest('.btn-komentar');
      if (btnKomentar) {
        bukaKomentar(btnKomentar);
        return;
      }
      const btnHapusKomentar = e.target.closest('.btn-hapus-komentar');
      if (btnHapusKomentar) {
        hapusKomentar(btnHapusKomentar.dataset.id);
      }
    });

        // [PESANAN] Beli produk lewat POST /api/pesanan
        const modalBeliEl = document.getElementById('modalBeli');
    const formBeli = document.getElementById('formBeli');
    let produkBeli = null;

    function hitungTotalBeli() {
      const jumlah = Number(formBeli.elements.jumlah.value) || 0;
      document.getElementById('beliTotal').textContent = formatRupiahClient(produkBeli.harga * jumlah);
    }

    function bukaBeli(btn) {
      produkBeli = { id: Number(btn.dataset.id), harga: Number(btn.dataset.harga), stok: Number(btn.dataset.stok) };
      document.getElementById('judulBeli').textContent = 'Beli: ' + btn.dataset.nama;

      if (formBeli) {
        formBeli.reset();
        const pilihanUkuran = formBeli.elements.ukuran;
        pilihanUkuran.innerHTML = '';
        btn.dataset.ukuran.split(',').filter(Boolean).forEach((u) => {
          const option = document.createElement('option');
          option.value = u.trim();
          option.textContent = u.trim();
          pilihanUkuran.appendChild(option);
        });
        formBeli.elements.jumlah.max = Math.min(produkBeli.stok, 10);
        document.getElementById('beliInfo').textContent =
          `Harga ${formatRupiahClient(produkBeli.harga)} · Stok ${produkBeli.stok}`;
        hitungTotalBeli();
      }
      bootstrap.Modal.getOrCreateInstance(modalBeliEl).show();
    }

    async function kirimPesanan(e) {
      e.preventDefault();
      const btnPesan = document.getElementById('btnPesan');
      btnPesan.disabled = true;
      btnPesan.textContent = 'Memproses...';

      try {
        const response = await fetch('/api/pesanan', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            produk_id: produkBeli.id,
            ukuran: Number(formBeli.elements.ukuran.value),
            jumlah: Number(formBeli.elements.jumlah.value),
          }),
        });
        const hasil = await response.json().catch(() => ({}));
        if (!response.ok) throw new Error(hasil.message || 'Gagal membuat pesanan');

        alert(`Pesanan ${hasil.data.kode} berhasil dibuat!\nTotal: ${formatRupiahClient(hasil.data.total)}`);
        location.reload();
      } catch (error) {
        alert(error.message);
        btnPesan.disabled = false;
        btnPesan.textContent = 'Pesan sekarang';
      }
    }

    // Form beli hanya ada jika pengunjung sudah login
    if (formBeli) {
      formBeli.addEventListener('submit', kirimPesanan);
      formBeli.elements.jumlah.addEventListener('input', hitungTotalBeli);
    }

    document.addEventListener('click', function (e) {
      const btnBeliProduk = e.target.closest('.btn-beli');
      if (btnBeliProduk) bukaBeli(btnBeliProduk);
    });

    // Chatbox UI + koneksi ke POST /api/chat
    const chatboxToggle = document.getElementById('chatboxToggle');
    const chatboxPanel = document.getElementById('chatboxPanel');
    const chatboxClose = document.getElementById('chatboxClose');
    const chatboxForm = document.getElementById('chatboxForm');
    const chatboxMessages = document.getElementById('chatboxMessages');
    const chatboxInput = document.getElementById('chatboxInput');
    const chatboxSend = document.getElementById('chatboxSend');

    function setChatboxOpen(open) {
      chatboxPanel.classList.toggle('is-open', open);
      chatboxPanel.setAttribute('aria-hidden', String(!open));
      chatboxToggle.setAttribute('aria-expanded', String(open));
      if (open) {
        setTimeout(() => chatboxInput.focus(), 150);
      }
    }

    function appendBubble(text, sender) {
      const bubble = document.createElement('div');
      bubble.className =
        sender === 'user'
          ? 'p-2 px-3 small chatbox-bubble-user align-self-end shadow-sm'
          : 'p-2 px-3 small chatbox-bubble-bot shadow-sm';
      bubble.textContent = text;
      chatboxMessages.appendChild(bubble);
      chatboxMessages.scrollTop = chatboxMessages.scrollHeight;
      return bubble;
    }

        // Pesan gagal dibuat berbeda agar tidak terlihat seperti jawaban AI
        function tampilkanError(bubble, text) {
      bubble.classList.add('chatbox-bubble-error');
      bubble.setAttribute('role', 'alert');
      bubble.textContent = text;
    }

    chatboxToggle.addEventListener('click', function () {
      setChatboxOpen(!chatboxPanel.classList.contains('is-open'));
    });

    chatboxClose.addEventListener('click', function () {
      setChatboxOpen(false);
    });

    chatboxForm.addEventListener('submit', async function (e) {
      e.preventDefault();
      const message = chatboxInput.value.trim();
      if (!message) return;

      appendBubble(message, 'user');
      chatboxInput.value = '';
      chatboxInput.disabled = true;
      chatboxSend.disabled = true;

      const loadingBubble = appendBubble('Mengetik...', 'bot');

      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ message }),
        });
        const data = await res.json();

        if (!res.ok) {
          tampilkanError(loadingBubble, data.message || 'Gagal menghubungi asisten.');
        } else {
          loadingBubble.textContent = data.reply;
        }
      } catch (err) {
        tampilkanError(loadingBubble, 'Terjadi gangguan koneksi ke server.');
      } finally {
        chatboxInput.disabled = false;
        chatboxSend.disabled = false;
        chatboxInput.focus();
      }
    });

    // Bandingkan Produk (Kiri vs Kanan di desktop, Atas vs Bawah di mobile)
    const daftarProduk = pageData.produk;
    const btnBukaBandingkan = document.getElementById('btnBukaBandingkan');
    const modalBandingkanEl = document.getElementById('modalBandingkan');
    const daftarPilihBandingkan = document.getElementById('daftarPilihBandingkan');
    const slotBandingKiri = document.getElementById('slotBandingKiri');
    const slotBandingKanan = document.getElementById('slotBandingKanan');
    const petunjukBandingkan = document.getElementById('petunjukBandingkan');
    const indikatorSlotAktif = document.getElementById('indikatorSlotAktif');
    const btnResetBandingkan = document.getElementById('btnResetBandingkan');

    let bandingKiriId = null;
    let bandingKananId = null;
    let slotAktif = 'kiri';

    function formatRupiahClient(angka) {
      return 'Rp ' + Number(angka || 0).toLocaleString('id-ID');
    }

    function cariProdukById(id) {
      return daftarProduk.find((item) => Number(item.id) === Number(id)) || null;
    }

    function tentukanSlotBerikutnya() {
      if (!bandingKiriId) return 'kiri';
      if (!bandingKananId) return 'kanan';
      return slotAktif;
    }

    function renderDaftarPilihBandingkan() {
      daftarPilihBandingkan.innerHTML = '';

      if (daftarProduk.length < 2) {
        const info = document.createElement('div');
        info.className = 'col-12';
        info.innerHTML = '<div class="alert alert-warning mb-0 small">Minimal butuh 2 produk untuk melakukan perbandingan.</div>';
        daftarPilihBandingkan.appendChild(info);
        return;
      }

      daftarProduk.forEach((p) => {
        const col = document.createElement('div');
        col.className = 'col-12 col-sm-6 col-lg-4';

        const isKiri = Number(bandingKiriId) === Number(p.id);
        const isKanan = Number(bandingKananId) === Number(p.id);

        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'w-100 text-start border rounded-3 p-2 d-flex align-items-center gap-2 banding-pilih-item' + (isKiri || isKanan ? ' is-selected' : '');
        btn.dataset.id = p.id;

        if (p.gambar) {
          const img = document.createElement('img');
          img.src = p.gambar;
          img.alt = p.nama;
          img.className = 'banding-pilih-thumb';
          btn.appendChild(img);
        } else {
          const thumbPlaceholder = document.createElement('div');
          thumbPlaceholder.className = 'banding-pilih-thumb bg-light border d-flex align-items-center justify-content-center text-muted small';
          thumbPlaceholder.textContent = '👟';
          btn.appendChild(thumbPlaceholder);
        }

        const info = document.createElement('div');
        info.className = 'flex-grow-1 min-w-0';

        const nama = document.createElement('div');
        nama.className = 'fw-semibold small text-truncate';
        nama.textContent = p.nama;

        const harga = document.createElement('div');
        harga.className = 'text-muted';
        harga.style.fontSize = '0.78rem';
        harga.textContent = formatRupiahClient(p.harga);

        info.appendChild(nama);
        info.appendChild(harga);
        btn.appendChild(info);

        if (isKiri || isKanan) {
          const badge = document.createElement('span');
          badge.className = isKiri ? 'badge text-bg-primary' : 'badge text-bg-dark';
          badge.textContent = isKiri ? 'Kiri' : 'Kanan';
          btn.appendChild(badge);
        }

        btn.addEventListener('click', function () {
          pilihProdukBandingkan(p.id);
        });

        col.appendChild(btn);
        daftarPilihBandingkan.appendChild(col);
      });
    }

    function buatSlotKosong(posisi) {
      const labelPosisi = posisi === 'kiri' ? 'Produk 1 (Kiri)' : 'Produk 2 (Kanan)';
      const box = document.createElement('div');
      box.className = 'banding-slot-kosong d-flex flex-column align-items-center justify-content-center p-4 text-center h-100';

      const title = document.createElement('div');
      title.className = 'fw-semibold mb-1';
      title.textContent = labelPosisi;

      const desc = document.createElement('p');
      desc.className = 'small text-muted mb-3';
      desc.textContent = 'Klik salah satu produk di daftar atas untuk memilih.';

      const btnTarget = document.createElement('button');
      btnTarget.type = 'button';
      btnTarget.className = slotAktif === posisi ? 'btn btn-sm btn-primary' : 'btn btn-sm btn-outline-secondary';
      btnTarget.textContent = slotAktif === posisi ? 'Sedang dipilih' : 'Pilih untuk slot ini';
      btnTarget.addEventListener('click', function () {
        slotAktif = posisi;
        renderBandingkan();
      });

      box.appendChild(title);
      box.appendChild(desc);
      box.appendChild(btnTarget);
      return box;
    }

    function buatKartuBanding(p, posisi, pembanding) {
      const card = document.createElement('div');
      card.className = 'card banding-card border h-100 shadow-sm';

      const header = document.createElement('div');
      header.className = 'card-header bg-white d-flex justify-content-between align-items-center py-2';

      const badgePosisi = document.createElement('span');
      badgePosisi.className = posisi === 'kiri' ? 'badge text-bg-primary' : 'badge text-bg-dark';
      badgePosisi.textContent = posisi === 'kiri' ? 'Produk 1 · Kiri' : 'Produk 2 · Kanan';

      const actions = document.createElement('div');
      actions.className = 'd-flex gap-1';

      const btnGanti = document.createElement('button');
      btnGanti.type = 'button';
      btnGanti.className = slotAktif === posisi ? 'btn btn-sm btn-primary py-0 px-2' : 'btn btn-sm btn-outline-secondary py-0 px-2';
      btnGanti.textContent = slotAktif === posisi ? 'Mengganti...' : 'Ganti';
      btnGanti.addEventListener('click', function () {
        slotAktif = posisi;
        renderBandingkan();
      });

      const btnHapusSlot = document.createElement('button');
      btnHapusSlot.type = 'button';
      btnHapusSlot.className = 'btn btn-sm btn-outline-danger py-0 px-2';
      btnHapusSlot.textContent = 'Hapus';
      btnHapusSlot.addEventListener('click', function () {
        if (posisi === 'kiri') {
          bandingKiriId = null;
          slotAktif = 'kiri';
        } else {
          bandingKananId = null;
          slotAktif = bandingKiriId ? 'kanan' : 'kiri';
        }
        renderBandingkan();
      });

      actions.appendChild(btnGanti);
      actions.appendChild(btnHapusSlot);
      header.appendChild(badgePosisi);
      header.appendChild(actions);
      card.appendChild(header);

      if (p.gambar) {
        const img = document.createElement('img');
        img.src = p.gambar;
        img.alt = p.nama;
        img.className = 'w-100 banding-img';
        card.appendChild(img);
      } else {
        const placeholder = document.createElement('div');
        placeholder.className = 'banding-img bg-light d-flex align-items-center justify-content-center text-muted';
        placeholder.textContent = 'Tanpa gambar';
        card.appendChild(placeholder);
      }

      const body = document.createElement('div');
      body.className = 'card-body';

      if (p.label) {
        const labelBadge = document.createElement('span');
        labelBadge.className = 'badge text-bg-primary mb-2';
        labelBadge.textContent = p.label;
        body.appendChild(labelBadge);
      }

      const title = document.createElement('h6');
      title.className = 'card-title fw-bold mb-0';
      title.textContent = p.nama;
      body.appendChild(title);
      card.appendChild(body);

      const list = document.createElement('ul');
      list.className = 'list-group list-group-flush small';

      const ukuranText = Array.isArray(p.ukuran) ? p.ukuran.join(', ') : (p.ukuran || '-');
      const lebihMurah = pembanding && Number(p.harga) < Number(pembanding.harga);
      const stokLebihBanyak = pembanding && Number(p.stok) > Number(pembanding.stok);

      const barisData = [
        {
          label: 'Harga',
          value: formatRupiahClient(p.harga),
          badge: lebihMurah ? { text: 'Lebih hemat', cls: 'text-bg-success' } : null,
        },
        {
          label: 'Kategori',
          value: p.kategori || '-',
          badge: null,
        },
        {
          label: 'Ukuran',
          value: ukuranText,
          badge: null,
        },
        {
          label: 'Stok',
          value: String(p.stok),
          badge: Number(p.stok) === 0
            ? { text: 'Habis', cls: 'text-bg-danger' }
            : (stokLebihBanyak ? { text: 'Lebih banyak', cls: 'text-bg-info' } : null),
        },
      ];

      barisData.forEach((row) => {
        const li = document.createElement('li');
        li.className = 'list-group-item d-flex justify-content-between align-items-center gap-2';

        const lbl = document.createElement('span');
        lbl.className = 'text-muted';
        lbl.textContent = row.label;

        const right = document.createElement('span');
        right.className = 'fw-semibold text-end d-flex align-items-center gap-2';

        if (row.badge) {
          const b = document.createElement('span');
          b.className = 'badge ' + row.badge.cls;
          b.textContent = row.badge.text;
          right.appendChild(b);
        }

        const val = document.createElement('span');
        val.textContent = row.value;
        right.appendChild(val);

        li.appendChild(lbl);
        li.appendChild(right);
        list.appendChild(li);
      });

      card.appendChild(list);
      return card;
    }

    function pilihProdukBandingkan(id) {
      if (slotAktif === 'kiri') {
        if (Number(bandingKananId) === Number(id)) {
          bandingKananId = null;
        }
        bandingKiriId = id;
        slotAktif = bandingKananId ? 'kiri' : 'kanan';
      } else {
        if (Number(bandingKiriId) === Number(id)) {
          bandingKiriId = null;
        }
        bandingKananId = id;
        slotAktif = bandingKiriId ? 'kanan' : 'kiri';
      }
      renderBandingkan();
    }

    function renderBandingkan() {
      slotAktif = tentukanSlotBerikutnya();

      const produkKiri = cariProdukById(bandingKiriId);
      const produkKanan = cariProdukById(bandingKananId);

      if (!produkKiri) {
        petunjukBandingkan.textContent = 'Pilih produk pertama untuk ditampilkan di sebelah kiri.';
      } else if (!produkKanan) {
        petunjukBandingkan.textContent = 'Pilih produk kedua untuk ditampilkan di sebelah kanan.';
      } else {
        petunjukBandingkan.textContent = 'Perbandingan siap! Klik produk lain atau tombol Ganti untuk mengubah pilihan.';
      }

      indikatorSlotAktif.textContent = slotAktif === 'kiri' ? 'Mengisi: Produk 1 (Kiri)' : 'Mengisi: Produk 2 (Kanan)';

      renderDaftarPilihBandingkan();

      slotBandingKiri.innerHTML = '';
      slotBandingKanan.innerHTML = '';

      slotBandingKiri.appendChild(
        produkKiri ? buatKartuBanding(produkKiri, 'kiri', produkKanan) : buatSlotKosong('kiri')
      );
      slotBandingKanan.appendChild(
        produkKanan ? buatKartuBanding(produkKanan, 'kanan', produkKiri) : buatSlotKosong('kanan')
      );
    }

    if (btnBukaBandingkan) {
      btnBukaBandingkan.addEventListener('click', function () {
        renderBandingkan();
        bootstrap.Modal.getOrCreateInstance(modalBandingkanEl).show();
      });
    }

    if (btnResetBandingkan) {
      btnResetBandingkan.addEventListener('click', function () {
        bandingKiriId = null;
        bandingKananId = null;
        slotAktif = 'kiri';
        renderBandingkan();
      });
    }

    // Pencarian Sepatu Real-time dari Database via GET /api/produk?q=...
    const formPencarian = document.getElementById('formPencarian');
    const inputCariSepatu = document.getElementById('inputCariSepatu');
    const btnResetCari = document.getElementById('btnResetCari');
    const infoPencarian = document.getElementById('infoPencarian');
    const daftarKoleksi = document.getElementById('daftarKoleksi');

    function buatKartuSepatu(p) {
      const col = document.createElement('div');
      col.className = 'col-sm-6 col-lg-4';

      const card = document.createElement('div');
      card.className = 'card h-100';

      if (p.gambar) {
        const img = document.createElement('img');
        img.src = p.gambar;
        img.className = 'card-img-top produk-img';
        img.alt = p.nama;
        card.appendChild(img);
      } else {
        const placeholder = document.createElement('div');
        placeholder.className = 'produk-placeholder d-flex align-items-center justify-content-center text-muted';
        placeholder.setAttribute('aria-hidden', 'true');
        placeholder.textContent = 'Tanpa gambar';
        card.appendChild(placeholder);
      }

      const body = document.createElement('div');
      body.className = 'card-body';

      if (p.label) {
        const badge = document.createElement('span');
        badge.className = 'badge text-bg-primary mb-2';
        badge.textContent = p.label;
        body.appendChild(badge);
      }

      const title = document.createElement('h3');
      title.className = 'h5 card-title';
      title.textContent = p.nama;

      const price = document.createElement('p');
      price.className = 'mb-1 fw-semibold';
      price.textContent = formatRupiahClient(p.harga);

      const detail = document.createElement('p');
      detail.className = 'small text-muted mb-0';
      const ukuranText = Array.isArray(p.ukuran) ? p.ukuran.join(', ') : (p.ukuran || '-');
      detail.textContent = `Kategori: ${p.kategori || '-'} · Ukuran: ${ukuranText || '-'} · Stok: ${p.stok}`;

      body.appendChild(title);
      body.appendChild(price);
      body.appendChild(detail);

      const footer = document.createElement('div');
      footer.className = 'card-footer bg-white border-0 pb-3 d-grid gap-2';

      const btnBeli = document.createElement('button');
      btnBeli.type = 'button';
      btnBeli.className = 'btn btn-primary w-100 btn-beli';
      btnBeli.dataset.id = p.id;
      btnBeli.dataset.nama = p.nama;
      btnBeli.dataset.harga = p.harga;
      btnBeli.dataset.stok = p.stok;
      btnBeli.dataset.ukuran = Array.isArray(p.ukuran) ? p.ukuran.join(',') : (p.ukuran || '');
      btnBeli.disabled = Number(p.stok) <= 0;
      btnBeli.textContent = Number(p.stok) > 0 ? 'Beli' : 'Stok habis';

      const btnKomentar = document.createElement('button');
      btnKomentar.type = 'button';
      btnKomentar.className = 'btn btn-outline-secondary w-100 btn-komentar';
      btnKomentar.dataset.id = p.id;
      btnKomentar.dataset.nama = p.nama;
      btnKomentar.textContent = 'Komentar';

      footer.appendChild(btnBeli);
      footer.appendChild(btnKomentar);

      card.appendChild(body);
      card.appendChild(footer);
      col.appendChild(card);
      return col;
    }

    function renderHasilKoleksi(items, keyword) {
      daftarKoleksi.innerHTML = '';

      if (keyword) {
        infoPencarian.textContent = `Menampilkan ${items.length} hasil untuk "${keyword}"`;
        btnResetCari.classList.remove('d-none');
      } else {
        infoPencarian.textContent = '';
        btnResetCari.classList.add('d-none');
      }

      if (!items.length) {
        const empty = document.createElement('p');
        empty.className = 'text-muted';
        empty.textContent = keyword
          ? `Sepatu dengan kata kunci "${keyword}" tidak ditemukan.`
          : 'Belum ada produk.';
        daftarKoleksi.appendChild(empty);
        return;
      }

      const row = document.createElement('div');
      row.className = 'row g-4';
      items.forEach((p) => row.appendChild(buatKartuSepatu(p)));
      daftarKoleksi.appendChild(row);
    }

    let searchTimer = null;
    async function cariSepatuDariDB(keyword) {
      const q = keyword.trim();
      infoPencarian.textContent = q ? 'Mencari di database...' : '';

      try {
        const url = q ? `${API}?q=${encodeURIComponent(q)}` : API;
        const res = await fetch(url);
        const data = await res.json();
        if (!res.ok) throw new Error(data.message || 'Gagal mencari produk');
        renderHasilKoleksi(data, q);
      } catch (err) {
        infoPencarian.textContent = err.message || 'Terjadi kesalahan saat mencari.';
      }
    }

    formPencarian.addEventListener('submit', function (e) {
      e.preventDefault();
      clearTimeout(searchTimer);
      cariSepatuDariDB(inputCariSepatu.value);
    });

    inputCariSepatu.addEventListener('input', function () {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(() => {
        cariSepatuDariDB(inputCariSepatu.value);
      }, 300);
    });

    btnResetCari.addEventListener('click', function (e) {
      e.preventDefault();
      clearTimeout(searchTimer);
      inputCariSepatu.value = '';
      cariSepatuDariDB('');
    });
  })();
