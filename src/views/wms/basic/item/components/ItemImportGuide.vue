<template>
  <ol class="import-instructions" data-runtime-i18n-ignore="true">
    <li>
      <h4>{{ $t('wmsGuide.fill') }}</h4>
      <p>{{ $t('wmsGuide.sheet') }}</p>
      <p>{{ $t('wmsGuide.fields') }}</p>
      <p>{{ $t('wmsGuide.numbers') }}</p>
      <p>{{ $t(isSupplier ? 'wmsGuide.vendor' : 'wmsGuide.platform') }}</p>
    </li>
    <li>
      <h4>{{ $t('wmsGuide.pack') }}</h4>
      <p>{{ $t('wmsGuide.folders') }}</p>
      <table>
        <thead><tr><th>Excel SKU</th><th>{{ $t('wmsGuide.archive') }}</th></tr></thead>
        <tbody>
          <tr><td>CC1001</td><td>CC1001/01.jpg<br>CC1001/02.jpg</td></tr>
          <tr><td>CC1002</td><td>CC1002/01.jpg</td></tr>
        </tbody>
      </table>
      <p>{{ $t('wmsGuide.root') }}</p>
    </li>
    <li>
      <h4>{{ $t('wmsGuide.send') }}</h4>
      <p>{{ $t('wmsGuide.results') }}</p>
      <p>{{ $t('wmsGuide.fix') }}</p>
    </li>
  </ol>
</template>

<script setup>
defineProps({ isSupplier: Boolean })
</script>

<style scoped>
.import-instructions {
  word-break: normal;
  overflow-wrap: break-word;
  margin: 0;
  padding: 0 10px 0 24px;
  font-size: 14px;
  line-height: 1.65;
  color: var(--el-text-color-regular);
}
li::marker { color: var(--el-color-primary-dark-2); font-weight: 600; }
li + li { margin-top: 16px; }
h4 { margin: 0 0 5px; font-size: 15px; font-weight: 600; color: var(--el-text-color-primary); }
p { margin: 3px 0; }
table {
  width: 100%;
  margin: 10px 0;
  border-collapse: collapse;
  text-align: left;
  font-size: 13px;
}
th, td { padding: 5px 12px; border: 1px solid var(--el-border-color-lighter); }
th { background: var(--el-fill-color-light); font-weight: 500; }
td { font-family: Consolas, monospace; }
td:first-child { width: 30%; }
</style>
