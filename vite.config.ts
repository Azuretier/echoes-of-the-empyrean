import {defineConfig} from 'vite'
export default defineConfig({
  base:'./',
  build:{
    target:'es2022',modulePreload:false,cssCodeSplit:false,assetsInlineLimit:2048,
    rollupOptions:{output:{inlineDynamicImports:true}},chunkSizeWarningLimit:1800,
  },
  server:{watch:{ignored:['**/qa/**','**/proof/**']},hmr:false}
})
