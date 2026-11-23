
<script setup>
import AppSidebar from './AppSidebar.vue'
import AppHeader from './AppHeader.vue'
</script>

<template>
  <div class="app-layout">
    <AppSidebar />

    <div class="main-container">
      <AppHeader />

      <main class="page-content">
        <RouterView />
      </main>

      <footer class="footer">
        <span>pausaactiva · Bienestar en comunidad</span>
        <span>Hecho para tu escuela ♧</span>
      </footer>
    </div>
  </div>
</template>

<style scoped>
.app-layout {
  display: flex;
  min-height: 100vh;
}

.main-container {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.page-content {
  flex: 1;
  padding: 45px;
  background: var(--color-background);
}

.footer {
  display: flex;
  justify-content: space-between;
  gap: 15px;
  padding: 18px 45px;
  background: var(--color-background);
  color: #7397a8;
  font-size: 10px;
}

@media (max-width: 768px) {
  .app-layout {
    flex-direction: column;
  }

  .page-content {
    padding: 20px;
  }

  .footer {
    padding: 18px 20px;
  }
}
</style>
