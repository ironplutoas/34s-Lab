---
title: RT-Thread 初级教程学习笔记
tags: [RTOS, RT-Thread, 嵌入式]
date: 2024-01-20
---

# RT-Thread 初级教程学习笔记

> 本文档总结自 RT-Thread 官方初级教程 PDF，包含 RTOS 基础概念、线程管理、同步机制、内存管理等核心知识点。

## 一、RTOS 概述

### 什么是 RTOS

RTOS（Real-Time Operating System，实时操作系统）是一种能在限定时间内对外部事件做出响应的操作系统。

### 前后台系统 vs RTOS

| 特性 | 前后台系统 | RTOS 系统 |
|------|-----------|----------|
| 任务调度 | 顺序执行 | 抢占式调度 |
| 响应时间 | 不确定 | 可预测 |
| 资源管理 | 手动管理 | 自动管理 |
| 复杂度 | 低 | 中等 |

### RTOS 的优势

1. **实时性**：能够在确定的时间内响应外部事件
2. **模块化**：任务独立，便于维护
3. **资源管理**：自动管理内存、CPU 等资源
4. **可扩展性**：易于添加新功能

---

## 二、RT-Thread 简介

### RT-Thread 特点

- 国产开源 RTOS
- 采用 Apache 2.0 协议
- 支持多种 MCU 平台
- 丰富的组件和软件包

### RT-Thread 版本

- **Nano 版本**：极简内核，适合资源受限设备
- **标准版本**：完整内核 + 组件，适合大多数应用
- **Smart 版本**：支持 MMU 的混合微内核操作系统

---

## 三、线程管理

### 线程的概念

线程是 RTOS 中最小的调度单元，每个线程都有独立的栈空间和上下文。

### 线程的状态

```
创建 ──→ 就绪 ←── 挂起
         │        ↑
         ↓        │
       运行 ──→ 阻塞
         │
         ↓
       关闭
```

### 线程 API

```c
// 创建动态线程
rt_thread_t rt_thread_create(const char *name,
                             void (*entry)(void *parameter),
                             void *parameter,
                             rt_uint32_t stack_size,
                             rt_uint8_t priority,
                             rt_uint32_t tick);

// 启动线程
rt_err_t rt_thread_startup(rt_thread_t thread);

// 线程休眠
rt_err_t rt_thread_sleep(rt_tick_t tick);

// 线程让出 CPU
rt_err_t rt_thread_yield(void);
```

### 线程优先级

- RT-Thread 支持 256 个优先级（0-255）
- 数字越小优先级越高
- 相同优先级线程采用时间片轮转调度

---

## 四、线程同步

### 信号量

用于线程间同步和互斥访问。

```c
// 创建信号量
rt_sem_t rt_sem_create(const char *name, rt_uint32_t value, rt_uint8_t flag);

// 获取信号量
rt_err_t rt_sem_take(rt_sem_t sem, rt_int32_t time);

// 释放信号量
rt_err_t rt_sem_release(rt_sem_t sem);
```

### 互斥量

用于保护临界区资源，支持优先级继承。

```c
// 创建互斥量
rt_mutex_t rt_mutex_create(const char *name, rt_uint8_t flag);

// 获取互斥量
rt_err_t rt_mutex_take(rt_mutex_t mutex, rt_int32_t time);

// 释放互斥量
rt_err_t rt_mutex_release(rt_mutex_t mutex);
```

### 事件集

用于一对多、多对多的线程同步。

```c
// 创建事件集
rt_event_t rt_event_create(const char *name, rt_uint8_t flag);

// 发送事件
rt_err_t rt_event_send(rt_event_t event, rt_uint32_t set);

// 接收事件
rt_err_t rt_event_recv(rt_event_t event,
                       rt_uint32_t set,
                       rt_uint8_t option,
                       rt_int32_t timeout,
                       rt_uint32_t *recved);
```

---

## 五、线程间通信

### 邮箱

用于传递固定大小的消息（4 字节）。

```c
// 创建邮箱
rt_mailbox_t rt_mb_create(const char *name, rt_size_t size, rt_uint8_t flag);

// 发送邮件
rt_err_t rt_mb_send(rt_mailbox_t mb, rt_uint32_t value);

// 接收邮件
rt_err_t rt_mb_recv(rt_mailbox_t mb, rt_uint32_t *value, rt_int32_t timeout);
```

### 消息队列

用于传递可变大小的消息。

```c
// 创建消息队列
rt_mq_t rt_mq_create(const char *name,
                     rt_size_t msg_size,
                     rt_size_t max_msgs,
                     rt_uint8_t flag);

// 发送消息
rt_err_t rt_mq_send(rt_mq_t mq, void *buffer, rt_size_t size);

// 接收消息
rt_err_t rt_mq_recv(rt_mq_t mq, void *buffer, rt_size_t size, rt_int32_t timeout);
```

---

## 六、内存管理

### 内存池

固定大小的内存块管理，分配速度快。

```c
// 创建内存池
rt_mp_t rt_mp_create(const char *name,
                     rt_size_t block_count,
                     rt_size_t block_size);

// 分配内存块
void *rt_mp_alloc(rt_mp_t mp, rt_int32_t time);

// 释放内存块
void rt_mp_free(void *block);
```

### 动态内存堆

类似 malloc/free 的内存管理方式。

```c
// 分配内存
void *rt_malloc(rt_size_t size);

// 释放内存
void rt_free(void *ptr);

// 重新分配内存
void *rt_realloc(void *rmem, rt_size_t newsize);
```

---

## 七、定时器

### 定时器类型

- **硬件定时器**：基于硬件计数器
- **软件定时器**：基于系统 tick

### 定时器 API

```c
// 创建定时器
rt_timer_t rt_timer_create(const char *name,
                           void (*timeout)(void *parameter),
                           void *parameter,
                           rt_tick_t time,
                           rt_uint8_t flag);

// 启动定时器
rt_err_t rt_timer_start(rt_timer_t timer);

// 停止定时器
rt_err_t rt_timer_stop(rt_timer_t timer);
```

---

## 八、初始化导出宏

RT-Thread 提供了自动初始化机制，通过宏将初始化函数放到特定段中。

```c
// 板级初始化（最早执行）
INIT_BOARD_EXPORT(fn);

// 设备初始化
INIT_DEVICE_EXPORT(fn);

// 组件初始化
INIT_COMPONENT_EXPORT(fn);

// 环境初始化
INIT_ENV_EXPORT(fn);

// 应用初始化
INIT_APP_EXPORT(fn);
```

---

## 九、开发环境搭建

### 使用 Env 工具

1. 下载 Env 工具
2. 配置环境变量
3. 使用 menuconfig 配置工程
4. 使用 scons 构建项目

### 使用 RT-Thread Studio

1. 下载并安装 RT-Thread Studio
2. 创建新项目
3. 配置开发板型号
4. 开始开发

---

## 十、最佳实践

### 任务设计原则

1. 任务功能单一，职责明确
2. 避免任务嵌套调用
3. 合理设置任务优先级
4. 任务间通信优先使用消息队列

### 内存使用原则

1. 尽量使用静态内存
2. 避免频繁动态分配释放
3. 监控内存使用情况
4. 注意内存对齐

### 调试技巧

1. 使用 rt_kprintf 输出调试信息
2. 使用 FinSH 控制台交互
3. 开启内核调试选项
4. 使用调试器断点分析

---

## 参考资料

- RT-Thread 官方文档：https://www.rt-thread.org/document/site/
- RT-Thread GitHub：https://github.com/RT-Thread/rt-thread
- RT-Thread 社区论坛：https://club.rt-thread.org/