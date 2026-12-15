// 训练完成成绩卡：用 Canvas 2D 绘制 5:4 分享图，导出临时文件路径。
//
// 设计约束：
// - 750x600 画布（5:4），导出 PNG，微信分享卡片按 5:4 裁切；
// - 只依赖系统字体，中文用 sans-serif 回退；
// - 颜色与 app.wxss 的品牌色保持一致。

var CARD_WIDTH = 750;
var CARD_HEIGHT = 600;

var COLORS = {
  bg: '#FFFFFF',
  brand: '#0F6B50',
  brandSoft: '#E8F1ED',
  accent: '#B6532A',
  ink: '#18201D',
  ink2: '#55605B',
  muted: '#66706B',
  line: '#E8ECE9',
  white: '#FFFFFF'
};

function roundRect(ctx, x, y, width, height, radius) {
  var r = Math.min(radius, width / 2, height / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + width, y, x + width, y + height, r);
  ctx.arcTo(x + width, y + height, x, y + height, r);
  ctx.arcTo(x, y + height, x, y, r);
  ctx.arcTo(x, y, x + width, y, r);
  ctx.closePath();
}

// 按字符换行，超出 maxLines 时截断并补省略号。
// 调用前必须已设置 ctx.font。导出便于单元测试。
function wrapText(ctx, text, maxWidth, maxLines) {
  var chars = String(text || '').split('');
  var lines = [];
  var line = '';
  var index = 0;

  while (index < chars.length) {
    var test = line + chars[index];
    if (ctx.measureText(test).width <= maxWidth) {
      line = test;
      index++;
      continue;
    }
    if (!line) {
      // 单字符就超宽，强行占一行，避免死循环
      line = chars[index];
      index++;
    }
    lines.push(line);
    line = '';
    if (lines.length === maxLines) break;
  }

  if (lines.length < maxLines && line) lines.push(line);

  if (index < chars.length && lines.length > 0) {
    var last = lines[lines.length - 1];
    while (last.length > 0 && ctx.measureText(last + '…').width > maxWidth) {
      last = last.slice(0, -1);
    }
    lines[lines.length - 1] = last + '…';
  }

  return lines;
}

function buildCardData(input) {
  var data = input || {};
  var completed = Number(data.completedExercises) || 0;
  var total = Number(data.totalExercises) || 0;
  return {
    planName: String(data.planName || '今日训练'),
    durationLabel: String(data.durationLabel || '0分钟'),
    exerciseLabel: completed + ' / ' + total,
    dateLabel: String(data.dateLabel || '')
  };
}

function drawCard(ctx, data) {
  var W = CARD_WIDTH;
  var H = CARD_HEIGHT;

  // 背景与顶部品牌条
  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = COLORS.brand;
  ctx.fillRect(0, 0, W, 14);

  // 页眉：品牌 + 日期
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.brand;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('FITFLOW', 48, 76);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.muted;
  ctx.font = '22px sans-serif';
  ctx.fillText(data.dateLabel, W - 48, 76);

  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 104);
  ctx.lineTo(W - 48, 104);
  ctx.stroke();

  // 完成勾选圆标
  var cx = W - 98;
  var cy = 168;
  var r = 40;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.brandSoft;
  ctx.fill();
  ctx.strokeStyle = COLORS.brand;
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - 22, cy);
  ctx.lineTo(cx - 7, cy + 15);
  ctx.lineTo(cx + 20, cy - 16);
  ctx.stroke();

  // 标题
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 64px sans-serif';
  ctx.fillText('训练完成', 48, 190);

  // 计划名称（最多两行）
  ctx.fillStyle = COLORS.brand;
  ctx.font = 'bold 34px sans-serif';
  var planLines = wrapText(ctx, data.planName, W - 220, 2);
  for (var i = 0; i < planLines.length; i++) {
    ctx.fillText(planLines[i], 48, 252 + i * 46);
  }

  // 副标题
  ctx.fillStyle = COLORS.ink2;
  ctx.font = '24px sans-serif';
  ctx.fillText('今天也完成了一次有效训练', 48, 252 + planLines.length * 46 + 8);

  // 分隔线
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 390);
  ctx.lineTo(W - 48, 390);
  ctx.stroke();

  // 统计：时长 / 完成动作
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 54px sans-serif';
  if (ctx.measureText(data.durationLabel).width > 288) {
    ctx.font = 'bold 42px sans-serif';
  }
  ctx.fillText(data.durationLabel, 48, 460);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '24px sans-serif';
  ctx.fillText('训练时长', 48, 498);

  ctx.fillStyle = COLORS.line;
  ctx.fillRect(352, 424, 2, 76);

  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 54px sans-serif';
  if (ctx.measureText(data.exerciseLabel).width > 300) {
    ctx.font = 'bold 42px sans-serif';
  }
  ctx.fillText(data.exerciseLabel, 390, 460);
  ctx.fillStyle = COLORS.muted;
  ctx.font = '24px sans-serif';
  ctx.fillText('完成动作', 390, 498);

  // 底部品牌标签
  ctx.fillStyle = COLORS.brandSoft;
  roundRect(ctx, 48, 524, 250, 48, 24);
  ctx.fill();
  ctx.fillStyle = COLORS.brand;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FitFlow 健身计划', 173, 548);

  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.muted;
  ctx.font = '22px sans-serif';
  ctx.fillText('选一次计划，完成一次训练', W - 48, 548);
}

// 品牌/功能分享卡数据归一化：首页与计划页共用。
function buildBrandData(input) {
  var data = input || {};
  var stats = Array.isArray(data.stats) ? data.stats.slice(0, 3).map(function (item) {
    return {
      value: String((item && item.value) || ''),
      label: String((item && item.label) || '')
    };
  }) : [];

  return {
    kicker: String(data.kicker || 'FITFLOW'),
    title: String(data.title || '今天练什么'),
    subtitle: String(data.subtitle || ''),
    stats: stats,
    footer: String(data.footer || '选一次计划，完成一次训练'),
    icon: data.icon === 'calendar' ? 'calendar' : 'play'
  };
}

// 品牌分享卡：标题 + 副标题 + 三项数据 + 图标，5:4。
function drawBrandCard(ctx, input) {
  var data = buildBrandData(input);
  var W = CARD_WIDTH;
  var H = CARD_HEIGHT;

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = COLORS.brand;
  ctx.fillRect(0, 0, W, 14);

  // 页眉：品牌 + 场景标签
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.brand;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('FITFLOW', 48, 76);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.muted;
  ctx.font = '22px sans-serif';
  ctx.fillText(data.kicker, W - 48, 76);

  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 104);
  ctx.lineTo(W - 48, 104);
  ctx.stroke();

  // 右上装饰圆 + 图标
  var cx = 648;
  var cy = 186;
  var r = 80;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.brandSoft;
  ctx.fill();

  if (data.icon === 'calendar') {
    ctx.strokeStyle = COLORS.brand;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    roundRect(ctx, cx - 30, cy - 26, 60, 54, 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 30, cy - 8);
    ctx.lineTo(cx + 30, cy - 8);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 14, cy - 36);
    ctx.lineTo(cx - 14, cy - 16);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 14, cy - 36);
    ctx.lineTo(cx + 14, cy - 16);
    ctx.stroke();
    ctx.fillStyle = COLORS.brand;
    ctx.beginPath();
    ctx.arc(cx - 14, cy + 10, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx + 10, cy + 10, 4, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = COLORS.brand;
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy - 24);
    ctx.lineTo(cx - 16, cy + 24);
    ctx.lineTo(cx + 26, cy);
    ctx.closePath();
    ctx.fill();
  }

  // 标题（单行，超长省略）
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 62px sans-serif';
  var titleLines = wrapText(ctx, data.title, 500, 1);
  ctx.fillText(titleLines[0] || '', 48, 200);

  // 橙色强调条
  ctx.fillStyle = COLORS.accent;
  roundRect(ctx, 48, 232, 64, 6, 3);
  ctx.fill();

  // 副标题（最多两行）
  ctx.fillStyle = COLORS.ink2;
  ctx.font = '28px sans-serif';
  var subLines = wrapText(ctx, data.subtitle, 620, 2);
  for (var i = 0; i < subLines.length; i++) {
    ctx.fillText(subLines[i], 48, 286 + i * 40);
  }

  // 分隔线与三项数据
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 372);
  ctx.lineTo(W - 48, 372);
  ctx.stroke();

  var xs = [48, 290, 532];
  for (var j = 0; j < data.stats.length && j < 3; j++) {
    var x = xs[j];
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.ink;
    ctx.font = 'bold 46px sans-serif';
    if (ctx.measureText(data.stats[j].value).width > 168) {
      ctx.font = 'bold 38px sans-serif';
    }
    ctx.fillText(data.stats[j].value, x, 440);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '22px sans-serif';
    ctx.fillText(data.stats[j].label, x, 478);
  }

  ctx.fillStyle = COLORS.line;
  ctx.fillRect(262, 396, 2, 84);
  ctx.fillRect(508, 396, 2, 84);

  // 底部品牌标签
  ctx.fillStyle = COLORS.brandSoft;
  roundRect(ctx, 48, 524, 250, 48, 24);
  ctx.fill();
  ctx.fillStyle = COLORS.brand;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FitFlow 健身计划', 173, 548);

  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.muted;
  ctx.font = '22px sans-serif';
  ctx.fillText(data.footer, W - 48, 548);
}

// 周报卡数据归一化：本周次数、时长、组数、动作数和 7 天打卡。
function buildWeeklyData(input) {
  var data = input || {};
  var days = Array.isArray(data.days) ? data.days.slice(0, 7).map(function (day) {
    return {
      label: String((day && day.label) || ''),
      done: !!(day && day.done),
      today: !!(day && day.today)
    };
  }) : [];
  while (days.length < 7) {
    days.push({ label: '', done: false, today: false });
  }

  var sessions = Number(data.sessions) || 0;
  var goal = Number(data.goal) || 3;
  var streak = Number(data.streak) || 0;
  var durationLabel = String(data.durationLabel || '0分钟');
  var subtitle;

  if (sessions === 0) {
    subtitle = '本周还没有训练记录';
  } else if (sessions >= goal) {
    subtitle = '本周目标已完成 · 共 ' + durationLabel;
  } else {
    subtitle = (streak > 0 ? '连续 ' + streak + ' 天 · ' : '') + '共 ' + durationLabel;
  }

  return {
    sessions: sessions,
    goal: goal,
    durationLabel: durationLabel,
    sets: Number(data.sets) || 0,
    exercises: Number(data.exercises) || 0,
    streak: streak,
    rangeLabel: String(data.rangeLabel || ''),
    footer: String(data.footer || '下周继续，保持节奏'),
    subtitle: subtitle,
    days: days
  };
}

// 周报分享卡：本周次数 + 连续天数 + 7 天打卡 + 三项汇总数据。
function drawWeeklyCard(ctx, input) {
  var data = buildWeeklyData(input);
  var W = CARD_WIDTH;
  var H = CARD_HEIGHT;

  ctx.fillStyle = COLORS.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = COLORS.brand;
  ctx.fillRect(0, 0, W, 14);

  // 页眉
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.brand;
  ctx.font = 'bold 24px sans-serif';
  ctx.fillText('FITFLOW', 48, 76);

  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.muted;
  ctx.font = '22px sans-serif';
  ctx.fillText(data.rangeLabel, W - 48, 76);

  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 104);
  ctx.lineTo(W - 48, 104);
  ctx.stroke();

  // 右上角进度圆环：按本周完成比例填充，达标时在中心显示对勾
  var cx = 648;
  var cy = 170;
  var r = 70;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fillStyle = COLORS.brandSoft;
  ctx.fill();

  ctx.beginPath();
  ctx.arc(cx, cy, 50, 0, Math.PI * 2);
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 10;
  ctx.stroke();

  var ratio = Math.min(1, data.sessions / Math.max(1, data.goal));
  if (ratio > 0) {
    ctx.beginPath();
    ctx.arc(cx, cy, 50, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ratio);
    ctx.strokeStyle = COLORS.brand;
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.stroke();
  }

  if (data.sessions >= data.goal) {
    ctx.strokeStyle = COLORS.brand;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 18, cy);
    ctx.lineTo(cx - 5, cy + 14);
    ctx.lineTo(cx + 20, cy - 16);
    ctx.stroke();
  }

  // 标题与副标题
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.ink;
  ctx.font = 'bold 56px sans-serif';
  var titleLines = wrapText(ctx, '本周 ' + data.sessions + ' / ' + data.goal + ' 次', 500, 1);
  ctx.fillText(titleLines[0] || '', 48, 190);

  ctx.fillStyle = COLORS.ink2;
  ctx.font = '26px sans-serif';
  var subLines = wrapText(ctx, data.subtitle, 620, 1);
  ctx.fillText(subLines[0] || '', 48, 246);

  // 7 天打卡时间线
  var startX = 48;
  var endX = W - 48;
  var step = (endX - startX) / 6;
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(startX, 320);
  ctx.lineTo(endX, 320);
  ctx.stroke();

  for (var i = 0; i < data.days.length; i++) {
    var x = startX + step * i;
    var day = data.days[i];

    ctx.textAlign = 'center';
    ctx.fillStyle = day.today ? COLORS.brand : COLORS.muted;
    ctx.font = (day.today ? 'bold ' : '') + '22px sans-serif';
    ctx.fillText(day.label, x, 292);

    if (day.today && !day.done) {
      ctx.beginPath();
      ctx.arc(x, 320, 15, 0, Math.PI * 2);
      ctx.fillStyle = COLORS.brandSoft;
      ctx.fill();
    }

    ctx.beginPath();
    ctx.arc(x, 320, 9, 0, Math.PI * 2);
    ctx.fillStyle = day.done || day.today ? COLORS.brand : COLORS.line;
    ctx.fill();
  }

  // 分隔线与三项汇总
  ctx.strokeStyle = COLORS.line;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(48, 380);
  ctx.lineTo(W - 48, 380);
  ctx.stroke();

  var stats = [
    { value: data.durationLabel, label: '训练时长' },
    { value: String(data.sets), label: '完成组数' },
    { value: String(data.exercises), label: '动作次数' }
  ];
  var xs = [48, 300, 552];
  for (var j = 0; j < stats.length; j++) {
    var sx = xs[j];
    ctx.textAlign = 'left';
    ctx.fillStyle = COLORS.ink;
    ctx.font = 'bold 44px sans-serif';
    if (ctx.measureText(stats[j].value).width > 200) {
      ctx.font = 'bold 36px sans-serif';
    }
    ctx.fillText(stats[j].value, sx, 448);
    ctx.fillStyle = COLORS.muted;
    ctx.font = '22px sans-serif';
    ctx.fillText(stats[j].label, sx, 486);
  }

  ctx.fillStyle = COLORS.line;
  ctx.fillRect(270, 396, 2, 84);
  ctx.fillRect(522, 396, 2, 84);

  // 底部品牌标签
  ctx.fillStyle = COLORS.brandSoft;
  roundRect(ctx, 48, 524, 250, 48, 24);
  ctx.fill();
  ctx.fillStyle = COLORS.brand;
  ctx.font = 'bold 22px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('FitFlow 健身计划', 173, 548);

  ctx.textAlign = 'right';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORS.muted;
  ctx.font = '22px sans-serif';
  ctx.fillText(data.footer, W - 48, 548);
}

// 将卡片绘制到 Canvas 2D 节点，并导出临时图片。
function render(canvas, input) {
  return new Promise(function (resolve, reject) {
    try {
      var ctx = canvas.getContext('2d');
      canvas.width = CARD_WIDTH;
      canvas.height = CARD_HEIGHT;
      ctx.clearRect(0, 0, CARD_WIDTH, CARD_HEIGHT);
      if (input && input.type === 'weekly') {
        drawWeeklyCard(ctx, input);
      } else if (input && input.type === 'brand') {
        drawBrandCard(ctx, input);
      } else {
        drawCard(ctx, buildCardData(input));
      }

      if (!wx.canvasToTempFilePath) {
        reject(new Error('canvasToTempFilePath unavailable'));
        return;
      }

      wx.canvasToTempFilePath({
        canvas: canvas,
        fileType: 'png',
        quality: 1,
        success: function (res) {
          if (res && res.tempFilePath) {
            resolve(res.tempFilePath);
          } else {
            reject(new Error('empty temp file path'));
          }
        },
        fail: function (err) {
          reject(err || new Error('canvasToTempFilePath failed'));
        }
      });
    } catch (err) {
      reject(err);
    }
  });
}

module.exports = {
  CARD_WIDTH: CARD_WIDTH,
  CARD_HEIGHT: CARD_HEIGHT,
  COLORS: COLORS,
  wrapText: wrapText,
  buildCardData: buildCardData,
  buildBrandData: buildBrandData,
  drawCard: drawCard,
  drawBrandCard: drawBrandCard,
  buildWeeklyData: buildWeeklyData,
  drawWeeklyCard: drawWeeklyCard,
  render: render
};
