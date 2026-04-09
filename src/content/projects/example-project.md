---
title: STM32 GPIO 入门实验
description: 学习 STM32F103 的 GPIO 配置，实现 LED 闪烁和按键检测
tags: [STM32, GPIO, MCU]
date: 2024-03-15
---

## 项目概述

这是一个 STM32 入门级实验项目，通过配置 GPIO 实现基础的输入输出控制。

## 技术要点

- GPIO 模式配置（输入、输出、复用）
- 推挽输出与开漏输出的区别
- 上拉/下拉电阻配置
- 按键消抖处理

## 代码示例

```c
// 配置 PA5 为推挽输出
void GPIO_Config(void) {
    RCC->APB2ENR |= RCC_APB2ENR_IOPAEN;

    GPIOA->CRL &= ~(GPIO_CRL_MODE5 | GPIO_CRL_CNF5);
    GPIOA->CRL |= GPIO_CRL_MODE5_1;  // Output mode, max speed 2 MHz
}
```

## 学习收获

通过这个项目，理解了 STM32 GPIO 的寄存器配置方式，为后续驱动开发打下基础。