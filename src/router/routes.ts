import type { RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  {
    path: '/auth/login',
    name: 'Login',
    component: () => import('@/views/auth/UserLogin.vue'),
    meta: { title: '登录', requiresGuest: true },
  },
  {
    path: '/auth/register',
    name: 'Register',
    component: () => import('@/views/auth/UserRegister.vue'),
    meta: { title: '注册', requiresGuest: true },
  },
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('@/views/auth/UserDashboard.vue'),
    meta: { title: '主页', requiresAuth: true },
  },
  {
    path: '/users/:uid',
    name: 'UserHome',
    component: () => import('@/views/auth/UserDashboard.vue'),
    meta: { title: '主页' },
  },
  {
    path: '/auth/profile',
    name: 'ProfileEdit',
    component: () => import('@/views/auth/UserProfileEdit.vue'),
    meta: { title: '编辑资料', requiresAuth: true },
  },
  {
    path: '/messages',
    name: 'Chat',
    component: () => import('@/views/messages/MessageList.vue'),
    meta: { title: '私信', requiresAuth: true },
  },
  {
    path: '/messages/:uid',
    name: 'ChatThread',
    component: () => import('@/views/messages/MessageThread.vue'),
    meta: { title: '私信', requiresAuth: true },
  },
  {
    path: '/probs/collections/',
    name: 'Collection',
    component: () => import('@/views/probs/ProbCollections.vue'),
    meta: { title: '题集' },
  },
  {
    path: '/probs/tags/:tagId/',
    name: 'Tag',
    component: () => import('@/views/probs/ProbTag.vue'),
    meta: { title: '题目标签' },
  },
  {
    path: '/probs/upload',
    name: 'ProblemUpload',
    component: () => import('@/views/probs/ProbEdit.vue'),
    meta: { title: '上传题目', requiresAuth: true },
  },
  {
    path: '/probs/collections/:probNo',
    name: 'Problem',
    component: () => import('@/views/probs/ProbDetail.vue'),
    meta: { title: '题目' },
  },
  {
    path: '/probs/collections/:probNo/edit',
    name: 'ProblemEdit',
    component: () => import('@/views/probs/ProbEdit.vue'),
    meta: { title: '编辑题目', requiresAuth: true },
  },
  {
    path: '/probs/collections/:probNo/images/',
    name: 'ProblemImages',
    component: () => import('@/views/images/ImageList.vue'),
    meta: { title: '图片列表', requiresAuth: true, postType: 0 },
  },
  {
    path: '/probs/collections/:probNo/upload-solution',
    name: 'SolutionUpload',
    component: () => import('@/views/probs/SolEdit.vue'),
    meta: { title: '上传题解', requiresAuth: true },
  },
  {
    path: '/probs/collections/:probNo/solutions/:solNo',
    name: 'Solution',
    component: () => import('@/views/probs/SolDetail.vue'),
    meta: { title: '题解' },
  },
  {
    path: '/probs/collections/:probNo/solutions/:solNo/edit',
    name: 'SolutionEdit',
    component: () => import('@/views/probs/SolEdit.vue'),
    meta: { title: '编辑题解', requiresAuth: true },
  },
  {
    path: '/probs/collections/:probNo/solutions/:solNo/images/',
    name: 'SolutionImages',
    component: () => import('@/views/images/ImageList.vue'),
    meta: { title: '图片列表', requiresAuth: true, postType: 1 },
  },
  {
    path: '/probs/submissions/:submitId',
    name: 'Submission',
    component: () => import('@/views/probs/SubmissionDetail.vue'),
    meta: { title: '我的提交', requiresAuth: true },
  },
]
