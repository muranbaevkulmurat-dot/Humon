КАК ЗАПУСТИТЬ HUMON
1. console.firebase.google.com → Create project.
2. Authentication → Sign-in method → включите Email/Password.
3. Firestore Database → Create → вкладка Rules → вставьте текст из firestore.rules → Publish.
4. Project settings → Your apps → значок Web → скопируйте настройки в config.js.
5. platform.claude.com → создайте API-ключ и пополните баланс (это платно).
6. vercel.com → загрузите эту папку (проще через GitHub или командой: npx vercel).
7. В Vercel → Settings → Environment Variables добавьте:
   ANTHROPIC_API_KEY = ваш ключ
   FIREBASE_API_KEY  = apiKey из config.js
   ALLOWED_EMAILS    = почты через запятую, кому разрешено пользоваться ИИ
8. Нажмите Redeploy. Добавьте адрес сайта в Firebase → Authentication → Settings → Authorized domains.
Никому не показывайте ANTHROPIC_API_KEY и не вставляйте его в index.html или config.js.
