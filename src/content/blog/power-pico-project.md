---
title: Power-Pico 项目学习笔记
excerpt: Power-Pico 便携式 USB 电流表项目学习记录，包含分层架构设计、LVGL GUI 开发、电流采样硬件原理
tags: [STM32, FreeRTOS, LVGL, 项目]
date: 2024-04-01
---

# Power-Pico 项目学习笔记

## 文档定位

- 这份笔记记录 Power-Pico 项目的代码理解、架构学习、硬件设计原理与开发实践。
- Power-Pico 是一款便携式 USB 电流表与低功耗分析仪，基于 STM32F411 + FreeRTOS + LVGL。
- 重点关注分层架构设计、LVGL GUI 开发、电流采样硬件原理、PD 协议实现。
- 通用嵌入式方法论应回流到 `嵌入式基础知识.md`。

## 记录规则

- 项目架构理解、调用链分析、关键代码位置：记在这里。
- 硬件原理（采样电路、档位切换、PD 协议）：记在这里。
- LVGL 移植步骤、适配层编写、GUI 线程模型：记在这里。
- 排障过程、调试经验、版本记录：记在这里。
- 新增学习记录尽量固定格式：目标、关键代码位置、理解要点、待验证项。

## 快速导航

1. 项目概述与目录结构
2. 分层架构理解
3. 硬件设计原理
4. LVGL GUI 开发
5. 调试与排障记录

---

## 一、项目概述与目录结构

> 概述：Power-Pico 项目的基本信息、技术栈、目录组织。

### 项目基本信息

| 项目属性 | 内容 |
|---------|------|
| 产品类型 | 便携式 USB 电流表与低功耗分析仪 |
| MCU | STM32F411CEU6（100MHz, ARM Cortex-M4） |
| RTOS | FreeRTOS |
| GUI | LVGL v9.2 |
| 开发环境 | Keil MDK / CMake |
| 上位机 | PySide6（Python Qt） |
| 通信方式 | USB CDC（虚拟串口） |

### 核心功能

- 高精度电流测量：1μA ~ 5A，三档电阻分段采样 + INA190 零漂移放大器
- 电压测量：高精度电压检测
- PD 协议诱骗：支持 PD2.0 PPS 协议，最高 20V/5A 输出
- 实时波形显示：LVGL 高性能图形界面
- 上位机软件：数据记录、导出、波形分析、固件升级

### 目录结构

```
Power-Pico/
├── firmware/           # 预编译固件（.hex/.bin）
├── hardware/           # 原理图 PDF
├── 3D models/          # STL 文件（3D 打印外壳）
├── PC_Client/          # Windows 上位机安装包
└── software/           # 嵌入式源代码
    ├── Power_Pico/     # 主程序（App）
    │   ├── Core/       # HAL 配置层（CubeMX 生成）
    │   ├── BSP/        # 板级驱动层
    │   ├── Middlewares/# 中间件（LVGL）
    │   └── Drivers/    # Driver 层（STM32 HAL）
    └── bootloader/     # 引导加载程序
```

---

## 二、分层架构理解

> 概述：分层架构的职责划分、调用关系、头文件包含规则。

### 分层架构组成

| 层级 | 职责 | 本项目对应目录 |
|------|------|---------------|
| App 层 | 业务逻辑、任务调度 | `Core/Src/main.c`、FreeRTOS 任务 |
| BSP 层 | 板级功能封装、业务语义接口 | `BSP/`（gate、lcd、beep...） |
| HAL 层 | 硬件参数配置 | `Core/Src/gpio.c`、`adc.c`... |
| Driver 层 | 寄存器操作、底层驱动 | `Drivers/STM32F4xx_HAL_Driver/` |
| 中间件层 | 第三方库 + 适配 | `Middlewares/LVGL/` |

### BSP 与 HAL 的关系

#### 调用方向

```
App 层 ──调用──→ BSP 层 ──调用──→ HAL/Driver 层 ──调用──→ 寄存器
```

#### 服务方向

```
Driver 层 ──服务──→ HAL 层 ──服务──→ BSP 层 ──服务──→ App 层
```

#### 平行与串行场景

| 场景 | 关系 | 示例 |
|------|------|------|
| 初始化 | 可平行 | BSP 自行调用 Driver 初始化专用引脚（gate.c 中 EN1/EN2） |
| 运行时控制 | BSP 调用 HAL/Driver | `beep_open()` → `HAL_TIM_PWM_Start()` |

### 头文件包含规则

| 层级 | 包含哪些头文件 |
|------|---------------|
| App 层 | BSP 头文件 + HAL 配置头文件 |
| BSP 层 | `main.h`（获得 Driver 层函数） + HAL 配置头文件 |
| HAL 配置层 | Driver 头文件 |
| Driver 层 | CMSIS + MCU 寄存器定义 |

**关键设计**：`main.h` 包含 `stm32f4xx_hal.h`，BSP 层只需包含 `main.h` 即可获得所有 HAL 函数。

### 完整调用链示例：GATE 档位切换

```
App 层调用：
    Gate_Set_Mode(GATE_MODE_HIGH);
        ↓
BSP 层（gate.c）：
    void Gate_Set_Mode(uint8_t mode) {
        flow_route_selection(mode);
    }
    void flow_route_selection(uint8_t selection) {
        HAL_GPIO_WritePin(EN1_PORT, EN1_PIN, GPIO_PIN_SET);
        HAL_GPIO_WritePin(EN2_PORT, EN2_PIN, GPIO_PIN_RESET);
    }
        ↓
Driver 层（stm32f4xx_hal_gpio.c）：
    void HAL_GPIO_WritePin(...) {
        GPIOx->BSRR = Pin;  // 写寄存器
    }
        ↓
硬件层：
    PB3 输出高电平，PA15 输出低电平
    → 控制 EN1/EN2 引脚 → 切换采样电阻档位
```

### 可移植性设计

```c
// BSP 层宏定义抽象硬件引脚
#define EN1_PORT    GPIOB   // 只在 BSP 层内部可见
#define EN1_PIN     GPIO_PIN_3

// 业务语义宏定义给 App 层使用
#define HIGH_CUR 3          // 高电流档位
#define LOW_CUR 1           // 低电流档位
```

**设计原则**：更换 MCU 时只需修改 BSP 层内部宏定义，App 层代码不受影响。

---

## 三、硬件设计原理

> 概述：电流采样电路、档位切换原理、PD 协议实现。

### 电流采样原理（待深入学习）

**基本概念**：通过采样电阻将电流转换为电压，经放大器放大后由 ADC 采样。

**档位切换**：
- HIGH_CUR：大电流档位（适合 mA ~ A 级测量）
- MID_CUR：中电流档位
- LOW_CUR：低电流档位（适合 μA 级测量）

**关键文件**：
- `BSP/GATE/gate.c`：档位切换控制
- `BSP/GATE/gate.h`：档位宏定义

**待验证项**：
- 采样电阻的具体阻值与对应量程
- INA190 放大器的增益配置
- ADC 采样精度与校准方法

### PD 协议诱骗（待深入学习）

**关键芯片**：FUSB302

**关键文件**：
- `BSP/PD/FUSB302_UFP.c`
- `BSP/PD/PD_UFP_Protocol.c`
- `BSP/PD/fusb302_dev.c`

**待验证项**：
- PD 协议握手流程
- PPS 模式配置方法
- 电压/电流请求的实现

---

## 四、LVGL GUI 开发

> 概述：LVGL 移植步骤、适配层设计、回调机制。

### LVGL 移植三步骤

| 步骤 | 内容 | 关键文件 |
|------|------|---------|
| 步骤1 | 添加 LVGL 源码，配置 lv_conf.h | `Middlewares/LVGL/lv_conf.h` |
| 步骤2 | 编写适配层 | `Middlewares/LVGL/porting/lv_port_disp.c` |
| 步骤3 | App 层调用初始化与定时处理 | FreeRTOS 任务中调用 `lv_timer_handler()` |

### 适配层代码位置

```c
// lv_port_disp.c
void lv_port_disp_init(void) {
    disp_init();                              // 调用 BSP 层 LCD_Init()
    lv_display_t *disp = lv_display_create(240, 240);
    lv_display_set_flush_cb(disp, disp_flush); // 注册回调
}

static void disp_flush(lv_display_t *disp, const lv_area_t *area, 
                       uint8_t *px_map) {
    LCD_Color_Render_Async(area->x1, area->y1, 
                           area->x2, area->y2, 
                           (uint16_t *)px_map);  // 调用 BSP 层
    lv_display_flush_ready(disp);               // 通知完成
}
```

### 回调机制原理

```
LVGL 渲染完成 → 调用 flush_cb → 适配层 disp_flush() → BSP 层 LCD 函数
```

**本质**：控制反转，LVGL 不知道具体硬件，通过回调解耦。

### BSP 层 LCD 驱动

```c
// lcd.c
void LCD_Color_Render_Async(u16 xsta, u16 ysta, 
                             u16 xend, u16 yend, 
                             u16 *color_p) {
    LCD_Address_Set(xsta, ysta, xend, yend);  // 设置显示区域
    swap_rgb565_buffer_fast(color_p, pixel_count); // 翻转字节序
    HAL_SPI_Transmit_DMA(&hspi2, (uint8_t*)color_p, pixel_count * 2); // DMA 发送
}
```

---

## 五、调试与排障记录

> 概述：后续调试过程中的问题记录。

### 记录模板

```
问题背景：XXX
目标：XXX
关键定位点：XXX
最终方案：XXX
验证结果：XXX
遗留风险：XXX
```

---

## 学习记录索引

| 日期 | 学习内容 | 状态 |
|------|---------|------|
| 2026-04-07 | 分层架构理解、LVGL 回调机制 | 已完成 |
| 待安排 | 电流采样硬件原理 | 待学习 |
| 待安排 | PD 协议诱骗实现 | 待学习 |
| 待安排 | LVGL 界面控件开发 | 待学习 |

---

**最后更新**：2026年4月7日

---

