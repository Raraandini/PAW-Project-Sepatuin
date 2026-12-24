  const btnLogout = document.getElementById('btnLogout');
  if (btnLogout) {
    btnLogout.addEventListener('click', async () => {
      if (!confirm('Apakah kamu yakin ingin logout?')) return;

      const res = await fetch('/api/auth/logout', { method: 'POST' });
      const data = await res.json().catch(() => ({}));

      alert(data.message || 'Logout berhasil!');
      window.location.href = '/login';
    });
  }
