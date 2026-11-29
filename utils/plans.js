// Curated executable workout plans for the local-first training flow.
const PLANS = [
  {
    id: 'starter-fullbody',
    name: '10 分钟全身唤醒',
    level: '初级',
    levelKey: 'beginner',
    duration: '约 10 分钟',
    durationMinutes: 10,
    desc: '无需器械的全身入门训练，动作简单、休息充分，适合第一次跟练或久坐后恢复活动。',
    goals: ['fat_loss', 'general'],
    equipment: ['bodyweight'],
    equipmentLabel: '自重',
    target: ['全身', '心肺'],
    warmup: '先原地踏步 60 秒，再做肩部环绕和手腕环绕各 20 秒。',
    cooldown: '完成慢走 60 秒，配合胸部和臀部拉伸。',
    exercises: [
      { exerciseId: '3211', sets: 2, reps: 8, restSeconds: 30, note: '膝盖着地，保持头到膝盖呈直线。' },
      { exerciseId: '3470', sets: 2, reps: 10, restSeconds: 30, note: '左右交替计为一次，前膝不超过脚尖。' },
      { exerciseId: '3013', sets: 2, reps: 12, restSeconds: 30, note: '顶部夹紧臀部，避免腰部过度反弓。' },
      { exerciseId: '0276', sets: 2, reps: 10, restSeconds: 30, note: '腰部贴地，对侧手脚缓慢伸展。' },
      { exerciseId: '2466', sets: 2, seconds: 20, restSeconds: 20, note: '保持肩、髋和脚踝稳定，按自身速度完成。' }
    ]
  },
  {
    id: 'bodyweight-strength',
    name: '15 分钟自重力量',
    level: '初级',
    levelKey: 'beginner',
    duration: '约 15 分钟',
    durationMinutes: 15,
    desc: '用俯卧撑、弓步和臀桥建立基础力量，适合没有器械、刚开始系统训练的人。',
    goals: ['muscle', 'general'],
    equipment: ['bodyweight'],
    equipmentLabel: '自重',
    target: ['胸肩', '下肢', '核心'],
    warmup: '肩部环绕 20 秒，徒手深蹲 10 次，臀桥 12 次。',
    cooldown: '胸部、髋部和腿后侧拉伸各 20 秒。',
    exercises: [
      { exerciseId: '3211', sets: 3, reps: 8, restSeconds: 35, note: '膝盖着地，肘部约向下 45 度。' },
      { exerciseId: '3470', sets: 3, reps: 8, restSeconds: 40, note: '左右交替计为一次，躯干保持直立。' },
      { exerciseId: '3013', sets: 3, reps: 12, restSeconds: 35, note: '顶部夹紧臀部，避免腰部代偿。' },
      { exerciseId: '0276', sets: 3, reps: 8, restSeconds: 30, note: '每侧完成 8 次，腰部持续贴地。' },
      { exerciseId: '3239', sets: 2, seconds: 30, restSeconds: 30, note: '双膝着地，肩胛骨保持稳定。' }
    ]
  },
  {
    id: 'home-core',
    name: '12 分钟核心稳定',
    level: '初级',
    levelKey: 'beginner',
    duration: '约 12 分钟',
    durationMinutes: 12,
    desc: '以抗伸展和躯干控制为主，不追求快速卷腹，适合腰腹力量薄弱和久坐人群。',
    goals: ['general', 'fat_loss'],
    equipment: ['bodyweight'],
    equipmentLabel: '自重',
    target: ['腰腹', '躯干稳定'],
    warmup: '猫牛式 30 秒，仰卧抱膝 30 秒。',
    cooldown: '婴儿式呼吸 30 秒，侧腰拉伸各 20 秒。',
    exercises: [
      { exerciseId: '0276', sets: 3, reps: 8, restSeconds: 25, note: '每侧完成 8 次，动作越慢越有效。' },
      { exerciseId: '0871', sets: 2, reps: 12, restSeconds: 30, note: '下背贴地，用腹部带动骨盆卷起。' },
      { exerciseId: '0687', sets: 2, reps: 16, restSeconds: 30, note: '左右交替计为一次，避免只转动手臂。' },
      { exerciseId: '0664', sets: 2, reps: 6, restSeconds: 35, note: '每侧保持 2 秒，髋部不要下沉。' },
      { exerciseId: '3239', sets: 2, seconds: 25, restSeconds: 30, note: '双膝着地，交替轻点对侧肩膀，髋部保持稳定。' }
    ]
  },
  {
    id: 'desk-reset',
    name: '8 分钟久坐舒展',
    level: '初级',
    levelKey: 'beginner',
    duration: '约 8 分钟',
    durationMinutes: 8,
    desc: '针对胸、背、髋和腿后侧的舒缓训练，适合办公室间隙或训练前热身。',
    goals: ['mobility', 'general'],
    equipment: ['bodyweight'],
    equipmentLabel: '自重',
    target: ['胸背', '髋部', '腿后侧'],
    warmup: '缓慢深呼吸 5 次，配合颈部小幅转动。',
    cooldown: '平躺放松 60 秒，感受呼吸恢复。',
    exercises: [
      { exerciseId: '1271', sets: 2, seconds: 20, restSeconds: 10, note: '动作轻柔，不追求疼痛感。' },
      { exerciseId: '1346', sets: 2, seconds: 20, restSeconds: 10, note: '跪姿后坐，背部保持自然伸展。' },
      { exerciseId: '0716', sets: 2, seconds: 20, restSeconds: 10, note: '缓慢侧倾头部，可用手轻扶，不追求疼痛感。' },
      { exerciseId: '1604', sets: 2, reps: 5, restSeconds: 15, note: '左右交替，动作范围以舒适为准。' }
    ]
  },
  {
    id: 'upper-body-dumbbell',
    name: '20 分钟上半身力量',
    level: '中级',
    levelKey: 'intermediate',
    duration: '约 20 分钟',
    durationMinutes: 20,
    desc: '用一对哑铃完成胸、背、肩和手臂训练，每个动作保留 2 次余力更利于稳定进步。',
    goals: ['muscle'],
    equipment: ['dumbbell'],
    equipmentLabel: '哑铃',
    target: ['胸部', '背部', '肩臂'],
    warmup: '肩部环绕、弹力带拉开或徒手推举 2 组。',
    cooldown: '胸部、背阔肌和手臂拉伸各 20 秒。',
    exercises: [
      { exerciseId: '0289', sets: 3, reps: 10, restSeconds: 60, note: '肩胛骨稳定，手腕保持中立。' },
      { exerciseId: '0293', sets: 3, reps: 12, restSeconds: 60, note: '背部平直，手肘贴近身体向后拉。' },
      { exerciseId: '2137', sets: 3, reps: 10, restSeconds: 60, note: '不要耸肩，重量以动作稳定为准。' },
      { exerciseId: '0285', sets: 2, reps: 12, restSeconds: 45, note: '左右交替，避免身体摆动借力。' },
      { exerciseId: '1731', sets: 2, reps: 12, restSeconds: 45, note: '肘部保持靠近身体，顶部不要锁死。' }
    ]
  },
  {
    id: 'lower-body',
    name: '18 分钟下肢塑形',
    level: '中级',
    levelKey: 'intermediate',
    duration: '约 18 分钟',
    durationMinutes: 18,
    desc: '围绕髋主导和单腿稳定安排动作，兼顾臀部、大腿和身体平衡。',
    goals: ['muscle', 'general'],
    equipment: ['bodyweight'],
    equipmentLabel: '自重',
    target: ['臀部', '大腿'],
    warmup: '臀桥 15 次，徒手深蹲 10 次，髋部环绕各 10 次。',
    cooldown: '股四头肌和臀部拉伸各 30 秒。',
    exercises: [
      { exerciseId: '3561', sets: 3, reps: 12, restSeconds: 35, note: '每侧完成 12 次，髋部保持水平。' },
      { exerciseId: '3470', sets: 2, reps: 10, restSeconds: 35, note: '左右交替计为一次，步幅保持稳定。' },
      { exerciseId: '3769', sets: 2, reps: 10, restSeconds: 35, note: '每侧完成 10 次，膝盖跟随脚尖方向。' },
      { exerciseId: '3543', sets: 2, reps: 8, restSeconds: 45, note: '落地轻柔，膝部不适时改为徒手深蹲。' },
      { exerciseId: '3639', sets: 2, reps: 10, restSeconds: 30, note: '缓慢转体，保持两侧次数一致。' }
    ]
  },
  {
    id: 'fullbody-advanced',
    name: '25 分钟全身力量循环',
    level: '进阶',
    levelKey: 'advanced',
    duration: '约 25 分钟',
    durationMinutes: 25,
    desc: '自重与哑铃组合的全身循环，训练推、拉、蹲和核心控制，适合已有训练基础的人。',
    goals: ['muscle', 'fat_loss'],
    equipment: ['mixed', 'dumbbell'],
    equipmentLabel: '哑铃或自重',
    target: ['全身', '力量', '体能'],
    warmup: '动态拉伸 2 分钟，再做 2 组轻重量热身。',
    cooldown: '慢走 2 分钟，全身静态拉伸各 20 秒。',
    exercises: [
      { exerciseId: '0289', sets: 3, reps: 10, restSeconds: 45, note: '可用自重俯卧撑替代。' },
      { exerciseId: '0293', sets: 3, reps: 12, restSeconds: 45, note: '可用弹力带划船替代。' },
      { exerciseId: '0291', sets: 3, reps: 12, restSeconds: 45, note: '可用徒手深蹲替代。' },
      { exerciseId: '2137', sets: 3, reps: 10, restSeconds: 45, note: '可用跪姿俯卧撑替代。' },
      { exerciseId: '0276', sets: 3, reps: 10, restSeconds: 30, note: '每侧完成 10 次，保持呼吸节奏。' }
    ]
  }
];

function getPlanById(id) {
  return PLANS.find(function (plan) { return plan.id === id; }) || null;
}

module.exports = { PLANS: PLANS, getPlanById: getPlanById };
