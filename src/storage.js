const config = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
}

export const cloudEnabled = Object.values(config).every((value) => Boolean(value?.trim()))
let connection

async function connect() {
  const [appSdk, authSdk, firestore] = await Promise.all([
    import('firebase/app'), import('firebase/auth'), import('firebase/firestore'),
  ])
  const app = appSdk.getApps().length ? appSdk.getApp() : appSdk.initializeApp(config)
  const auth = authSdk.getAuth(app)
  await auth.authStateReady()
  const user = auth.currentUser ?? (await authSdk.signInAnonymously(auth)).user
  const db = firestore.getFirestore(app)
  return { firestore, plans: firestore.collection(db, 'users', user.uid, 'plans') }
}

function getConnection() {
  if (!connection) {
    connection = connect().catch((error) => {
      connection = undefined
      throw error
    })
  }
  return connection
}

export async function savePlan(scenario, result) {
  const { firestore, plans } = await getConnection()
  await firestore.addDoc(plans, {
    title: scenario.title.trim() || scenario.destination.name.trim(),
    schemaVersion: 1,
    scenario,
    result,
    createdAt: firestore.serverTimestamp(),
  })
}

export async function listPlans() {
  const { firestore, plans } = await getConnection()
  const snapshot = await firestore.getDocs(firestore.query(
    plans, firestore.orderBy('createdAt', 'desc'), firestore.limit(20),
  ))
  return snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
}
