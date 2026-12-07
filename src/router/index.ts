import { createRouter, createWebHistory } from 'vue-router'
import { drugById } from '../content/drugs'
import { useInjectionsStore } from '../stores/injections'
import { useProfileStore } from '../stores/profile'
import BodyView from '../views/BodyView.vue'
import DialView from '../views/DialView.vue'
import HomeView from '../views/HomeView.vue'
import InjectionsView from '../views/InjectionsView.vue'
import InstructionsView from '../views/InstructionsView.vue'
import OnboardingView from '../views/OnboardingView.vue'
import SettingsView from '../views/SettingsView.vue'
import WeightSettingsView from '../views/WeightSettingsView.vue'

export const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior() {
    return { top: 0 }
  },
  routes: [
    { path: '/onboarding', name: 'onboarding', component: OnboardingView },
    { path: '/', name: 'home', component: HomeView },
    { path: '/injections', name: 'injections', component: InjectionsView },
    { path: '/body', name: 'body', component: BodyView },
    { path: '/body/settings', name: 'settings', component: WeightSettingsView },
    { path: '/instructions', name: 'instructions', component: InstructionsView },
    { path: '/settings', name: 'preferences', component: SettingsView },
    { path: '/dial', name: 'dial', component: DialView },
  ],
})

router.beforeEach((to) => {
  const profile = useProfileStore()
  if (!profile.onboardingDone) {
    const injections = useInjectionsStore()
    const started = injections.count > 0 || profile.courseStart != null || profile.doseMg != null
    if (started) profile.completeOnboarding()
  }
  if (!profile.onboardingDone && to.name !== 'onboarding') return { name: 'onboarding' }
  if (to.name === 'dial' && (drugById(profile.drugId)?.device !== 'pen' || !profile.showClicks)) return { name: 'preferences' }
})
