---
title: 嵌入式基础知识
tags: [嵌入式, C语言, RTOS, ARM]
date: 2024-03-15
---

﻿# 嵌入式基础知识

## 文档定位

- 这份笔记只记录通用、可迁移的嵌入式基础知识，主要来自书籍阅读、原理总结和通用工程经验。
- 不记录具体公司的平台细节、项目流程、Ticket 过程和账号环境，这些内容统一放到独立的公司工作笔记中。
- 新增内容时，优先判断它是否“脱离公司和芯片后依然成立”；如果成立，记在这里。

## 使用规则

- 适合记录：C/C++ 基础、内存与位操作、RTOS 共性、驱动框架思想、ARM 通用知识、调试方法、工程化通识。
- 不适合记录：Qorvo 专用命令、某平台编译流程、某公司网络/账号/环境配置、具体 Ticket 排障过程。
- 建议阅读顺序：语言基础 -> 嵌入式通用设计 -> RTOS 与调试 -> ARM 与硬件 -> 工程工具 -> 补充算法。

## 快速导航

1. 语言基础：C / C++
2. 嵌入式通用设计与开发
3. ARM、硬件与外设
4. 工程工具与开发环境
5. 补充能力：算法与阅读摘记

## 一、语言基础：C / C++

> 概述：面向嵌入式开发最常用的语言基础，重点是内存、关键字、指针、数组、结构体、预处理和 C++ 关键语法。

### C语言

> 本章小结：C 部分优先掌握“存储期、作用域、指针与数组、结构体布局、预处理器、位操作”这 6 件事。具体 IDE 或平台示例只当作理解工具链关系的样板，不必死记步骤。

#### 复习导航

如果是为了嵌入式复习，建议按这个顺序回看：

1. `内存空间`：先建立 `.text / .rodata / .data / .bss / heap / stack` 的整体图
2. `关键字`：重点看 `static`、`const`、`volatile`、`extern`
3. `指针` 和 `数组`：这是后面驱动、寄存器访问和接口设计的基础
4. `结构体` 和 `函数`：对应模块封装、参数传递和接口边界
5. `位操作` 和 `预处理器`：对应寄存器配置、宏封装和底层驱动习惯
6. `优先级`：不要求死背，但要知道哪些表达式必须主动加括号

如果只是临时查问题：

- 查变量为什么“值不对 / 生命周期不对”：优先看 `内存空间`、`存储类别`、`static`
- 查寄存器读写和中断共享变量：优先看 `volatile`、`位操作`
- 查头文件、宏、条件编译：优先看 `预处理器和C库`

#### 高频概念速记

- **存储期**回答“这个对象活多久”，**作用域**回答“这个名字在哪能访问到”
- `static` 最容易混：文件作用域时更偏“隐藏可见性”，函数内时更偏“延长生命周期”
- `const` 限制的是“通过这个名字是否可写”，不等于“必然放在只读段”
- `volatile` 约束的是编译器优化，不负责原子性和线程同步
- 数组名在很多表达式里会退化成指针，但数组和指针不是同一个概念
- 结构体大小不仅取决于成员之和，还取决于对齐规则和尾部填充
- 宏更像“文本替换”，`inline` / 函数更像“语言级语义”

#### 常见易错点

- 把 `volatile` 当成并发同步手段
- 把 `char * const` 和 `const char *` 混为一谈
- 误以为“局部 `const` 一定在 Flash”
- 忘记头文件保护和 `extern "C"` 混编边界
- 在宏里不加括号，导致优先级错误
- 把数组当可修改指针使用，例如试图对数组名自增
- 对结构体布局做想当然判断，而不验证 `sizeof`、对齐和 `packed` 后果

#### 典型代码导读

本章里最值得反复看的代码，不是为了背代码，而是为了记“为什么要这样写”：

- `头文件格式&C++中引用C语句`：看头文件保护和混编边界
- `内存空间`：看变量写法和落段的对应关系
- `static` 相关示例：看隐藏、静态存储期和默认初始化
- `数组作为函数形参`、`多维数组的解引用`：看数组退化和参数传递
- `复杂函数声明`：看声明是如何从右往左读的
- `位字段`、`位操作`：看寄存器风格代码的表达方式

#### 1. 创建CPP项目，同时兼容C

> 注：本节更适合作为“Windows 下 C/C++ 工程与构建系统示例”，不是所有嵌入式平台都通用。真正需要沉淀的是 Make / CMake / Ninja / 编译器之间的关系，而不是某个 IDE 的点击路径。

##### **搭建环境**

1.[MSYS2能够搭建windows环境下的一系列编译工具链](https://www.msys2.org/)

使用上面链接下载好msys2，然后运行

```shell
#以下都是安装到mingw64终端中
pacman -S mingw-w64-x86_64-gcc
pacman -S mingw-w64-x86_64-cmake mingw-w64-x86_64-extra-cmake-modules
pacman -S mingw-w64-x86_64-make
pacman -S mingw-w64-x86_64-gdb
pacman -S mingw-w64-x86_64-toolchain
pacman -S mingw-w64-x86_64-ninja
```

最后要添加到环境变量中，添加的文件夹是mingw64/bin

2.Visual studio code里面下载插件，红色框中的插件都是需要的

![image-20251223225454478](/images/notes/image-20251223225454478.png)

##### **创建项目——mingw64作为构建系统工具**

创建项目ctrl+shift+p，输入create c++ project，然后创建新项目，会得到下图中的文件架构，Makefile就是多文件编译时会使用到的编译规则，用来指定要编译的文件。里面的clean，run就是自己可以自定义的两个命令

![image-20251223225646467](/images/notes/image-20251223225646467.png)

```makefile
#
# 'make'        build executable file 'main'
# 'make clean'  removes all .o and executable files
#
SHELL := cmd.exe
.SHELLFLAGS := /c
# define the Cpp compiler to use
CXX = g++

# define any compile-time flags
CXXFLAGS	:= -std=c++17 -Wall -Wextra -g

# define library paths in addition to /usr/lib
#   if I wanted to include libraries not in /usr/lib I'd specify
#   their path using -Lpath, something like:
LFLAGS =

# define output directory
OUTPUT	:= output

# define source directory
SRC		:= src

# define include directory
INCLUDE	:= include

# define lib directory
LIB		:= lib

ifeq ($(OS),Windows_NT)
MAIN	:= main.exe
SOURCEDIRS	:= $(SRC)
INCLUDEDIRS	:= $(INCLUDE)
LIBDIRS		:= $(LIB)
FIXPATH = $(subst /,\,$1)
RM			:= del /q /f
MD	:= mkdir
ECHO := echo
else
MAIN	:= main
SOURCEDIRS	:= $(shell find $(SRC) -type d)
INCLUDEDIRS	:= $(shell find $(INCLUDE) -type d)
LIBDIRS		:= $(shell find $(LIB) -type d)
FIXPATH = $1
RM = rm -f
MD	:= mkdir -p
ECHO := echo
endif

# define any directories containing header files other than /usr/include
INCLUDES	:= $(patsubst %,-I%, $(INCLUDEDIRS:%/=%))

# define the C libs
LIBS		:= $(patsubst %,-L%, $(LIBDIRS:%/=%))

# define the C source files
SOURCES		:= $(wildcard $(patsubst %,%/*.cpp, $(SOURCEDIRS)))

# define the C object files
OBJECTS		:= $(SOURCES:.cpp=.o)

# define the dependency output files
DEPS		:= $(OBJECTS:.o=.d)

#
# The following part of the makefile is generic; it can be used to
# build any executable just by changing the definitions above and by
# deleting dependencies appended to the file from 'make depend'
#

OUTPUTMAIN	:= $(call FIXPATH,$(OUTPUT)/$(MAIN))

# 【修改1】all目标依赖 实际的exe文件(OUTPUTMAIN) 而非抽象的MAIN
all: $(OUTPUT) $(OUTPUTMAIN)
	@$(ECHO) Executing 'all' complete!

$(OUTPUT):
	$(MD) $(OUTPUT)

# 【修改2】目标从抽象的MAIN改为实际的exe文件(OUTPUTMAIN)
# Make会检查OUTPUTMAIN的时间戳，仅当它比源码旧/不存在时才重新编译
$(OUTPUTMAIN): $(OBJECTS)
	$(CXX) $(CXXFLAGS) $(INCLUDES) -o $(OUTPUTMAIN) $(OBJECTS) $(LFLAGS) $(LIBS)

# include all .d files
-include $(DEPS)

# this is a suffix replacement rule for building .o's and .d's from .c's
# it uses automatic variables $<: the name of the prerequisite of
# the rule(a .c file) and $@: the name of the target of the rule (a .o file)
# -MMD generates dependency output files same name as the .o file
# (see the gnu make manual section about automatic variables)
.cpp.o:
	$(CXX) $(CXXFLAGS) $(INCLUDES) -c -MMD $<  -o $@

.PHONY: clean
clean:
# 	$(RM) $(OUTPUTMAIN)
	$(RM) $(call FIXPATH,$(OBJECTS))
	$(RM) $(call FIXPATH,$(DEPS))
	@$(ECHO) Cleanup complete!

run: all
	$(call FIXPATH,$(OUTPUTMAIN))
	@$(ECHO) Executing 'run: all' complete!
```

下列是在代码写好后要输入的指令

```shell
#编译
mingw32-make
#清除中间文件
mingw32-make clean
#运行可执行文件
mingw32-make run
```

##### **创建项目——ninja作为构建系统工具**

工具链：vscode(编码)——cmake(构建系统生成器)——ninja(构建系统执行器)——g++编译器——gdb

如果目标项目叫做autobuild_sort_project，那么在这个文件夹下写CMakeLists.txt

```cmake
cmake_minimum_required(VERSION 3.16)
project(AutoBuildSortProject)
#设置C++标准
set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
#设置输出目录
set(CMAKE_RUNTIME_OUTPUT_DIRECTORY ${CMAKE_BINARY_DIR}/bin)
#添加源文件
file(GLOB SOURCES "src/*.cpp")
add_executable(sort_main ${SOURCES})

#头文件目录
target_include_directories(sort_main PRIVATE include)

#调试标志
if(CMAKE_BUILD_TYPE STREQUAL "Debug")
    set(CMAKE_CXX_FLAGS "${CMAKE_CXX_FLAGS} -Wall -Wextra -g")
endif()
```

同时创建.vscode文件夹，写task.json,setting.json,launch.json

```json
// launch.json
{
    "configurations": [
        {
            "name": "(gdb) Launch",
            "type": "cppdbg",
            "request": "launch",
            "program": "${workspaceFolder}/build/bin/sort_main.exe",
            "cwd": "${workspaceFolder}",
            "MIMode": "gdb",
            "setupCommands": [
                {
                    "description": "Enable pretty-printing for gdb",
                    "executable": "C:/msys64/mingw64/bin/gdb.exe",
                    "command": "-enable-pretty-printing",
                    "ignoreFailures": true
                }
            ],
            "preLaunchTask": "CMake: Build",
            "externalConsole": false
        }
    ]
}
```

```json
// setting.json
{
    "cmake.buildDirectory": "${workspaceFolder}/build",
    "cmake.generator": "Ninja",
    "cmake.configureSettings": {
        "CMAKE_BUILD_TYPE": "Debug"
    }
}
```

```json
// task.json
{
    "version": "2.0.0",
    "tasks": [
        {
            "label": "CMake Configure",
            "type": "shell",
            "command": "cmake",
            "args": [
                "-G", "Ninja",
                "-B", "build",             // 👈 构建目录：autobuild_sort_project/build
                "-S", "."                  // 👈 源码目录：当前（autobuild_sort_project/）
            ],
            "options": {
                "cwd": "${workspaceFolder}"
            },
            "problemMatcher": ["$gcc"],
            "group": "build"
        },
        {
            "label": "CMake Build",
            "type": "shell",
            "command": "ninja",
            "args": ["-C", "build"],
            "options": {
                "cwd": "${workspaceFolder}"
            },
            "problemMatcher": ["$gcc"],
            "group": "build",
            "dependsOn": ["CMake Configure"]
        }
    ]
}
```

写完后中断进入项目根目录，如果要不使用下面的命令，需要直接打开要使用的.vscode文件夹所在的根目录，然后把扩展中的C/C++compile&run给disable。

```shell
cmake -G Ninja -B build
ninja -C build
.\build\bin\main.exe
```





#### 2. 头文件格式&C++中引用C语句

```c++
#ifndef __DRV_FLASH_H__
#define __DRV_FLASH_H__
////////////////////////////
//引用C语句
#ifdef __cplusplus
extern "C" {
#endif

#ifdef __cplusplus
}
#endif
////////////////////////////
#endif  /* __DRV_FLASH_H__ */
```



#### 3. 内存空间

先记住 3 条原则：

1. 生命周期看“存储期”，作用域看“声明位置”，二者不要混淆。
2. 变量最终落在哪个段，取决于编译器、优化级别、ABI 和链接脚本，下面的表是通用规律，不是绝对定律。
3. MCU 的 Flash/RAM 地址分布除了语言规则，还会受到启动文件、向量表和 linker script 的影响。

##### 常见段与启动行为

| 段 / 区域 | 常见内容 | 启动阶段行为 | 常见存储位置 |
| --------- | -------- | ------------ | ------------ |
| `.text` | 程序代码、只执行函数体 | 直接从镜像执行 | Flash / ROM |
| `.rodata` | 字符串字面量、只读查表数据、部分常量 | 直接从镜像读取 | Flash / ROM |
| `.data` | 已初始化的全局 / 静态变量 | 启动时从 Flash 拷贝到 RAM | RAM |
| `.bss` | 未初始化或零初始化的全局 / 静态变量 | 启动时清零 | RAM |
| heap | 动态分配对象 | 运行时由分配器管理 | RAM |
| stack | 局部自动变量、函数参数、返回地址 | 函数调用时压栈 / 出栈 | RAM |
| 向量表 | 中断向量和初始栈顶 | 复位后最先参与启动 | 通常在 Flash 起始处 |
| MMIO / SFR | 外设寄存器映射地址 | 不属于普通程序段 | 固定外设地址空间 |

##### 常见变量与通用规律

| 写法 / 类型 | 常见落位 | 生命周期 | 说明 |
| ----------- | -------- | -------- | ---- |
| `int g = 1;` | `.data` | 整个程序运行期 | 已初始化全局变量 |
| `int g;` | `.bss` | 整个程序运行期 | 未初始化全局变量 |
| `static int s;` | `.data` / `.bss` | 整个程序运行期 | 作用域受 `static` 约束，生命周期不变 |
| `int local;` | stack | 当前函数调用期 | 自动存储期 |
| `const int table[] = {...};` | 常见为 `.rodata` | 视定义位置而定 | 是否进只读段受编译器和优化影响 |
| `"hello"` | `.rodata` | 整个程序运行期 | 字符串字面量通常只读 |
| `malloc()` 返回对象 | heap | 直到 `free` | 指针变量本身不一定在堆上 |
| `volatile int flag;` | 与原类型相同 | 与原类型相同 | `volatile` 不改变落段，只改变访问语义 |
| 枚举常量 | 常为编译期常量 | 不适用 | 不等于“枚举变量” |
| `_Thread_local int tls;` | TLS | 线程生命周期 | 有 RTOS / 线程支持时才有意义 |

##### 典型布局示意

通常可粗略理解为：低地址侧是代码和只读数据，中间是 `.data` / `.bss`，堆向上增长，栈向下增长。但在 MCU 上是否存在独立 heap、栈放在哪里、RAM 是否分 bank，都要以链接脚本和芯片手册为准。

##### 容易误解的点

- `const` 表示“通过这个名字不可写”，不等于“一定在 Flash”。局部 `const` 变量完全可能仍在栈上。
- `volatile` 不保证原子性，也不提供线程同步，只能阻止编译器把访问优化掉。
- `register` 只是旧式提示，现代编译器通常自行决定是否放寄存器。
- `enum Color c;` 是普通变量；`RED` 这种枚举成员才更接近编译期常量。
- `char * const p` 是“指针本身不可改”；`const char * p` 是“指向内容不可改”。嵌入式里后者更常见。

#### 4. 关键字

##### auto

说明符表明变量是自动存储期，只能用于块作用域的变量声明中，目的是为了表面此处的变量是块作用域，自动存储器，无链接，但在C/C++混合项目中由于auto的意思不同所以最好不要使用

##### register

只用于块作用域的变量，请求最快速度访问该变量，同时地址不可获取

##### volatile

`volatile` 的核心含义是：**对这个对象的每次读写都属于“有副作用的可观察访问”**，编译器不应随意把它缓存到寄存器、合并访问或直接删掉。

典型场景：

- 内存映射寄存器，例如 UART / GPIO / SPI 状态寄存器
- ISR 与主循环共享的标志位
- 会被 DMA、硬件或其他执行上下文异步改变的对象

它**不能**解决的问题：

- 不能保证原子性
- 不能替代锁、临界区或消息队列
- 不能保证多核 / 多线程之间的顺序一致性

可以把它和下面几类手段区分开：

| 需求 | 合适手段 |
| ---- | -------- |
| 防止寄存器访问被优化掉 | `volatile` |
| 保证单次读改写原子性 | `_Atomic` / 原子 API |
| 防止中断打断临界更新 | 关中断 / 临界区 |
| 多任务同步和互斥 | 锁、信号量、队列 |

编译器在看到如下代码时，普通变量可能只读一次再复用寄存器值：

```c
cal = x;
val = x;
```

如果 `x` 可能被硬件、中断或别的执行上下文异步修改，那么把它声明为 `volatile`，编译器就会更保守地保留这两次访问。

可以在声明中同时使用 `const` 和 `volatile`

```c
volatile const int loc;
const volatile int * ploc;
```

##### restrict

只能用于指针，表明该指针式访问数据对象==唯一==且是==初始化==的方式。唯一就是没有其他指针指向这个数组或者变量，初始化是指在声明的时候加上restrict

##### _Atomic

C11 原子类型。它解决的是“并发读写的原子性和顺序性”问题，而不是硬件寄存器访问问题。

```c
_Atomic int dogs;
```

如果问题来自多线程 / 多任务 / 中断并发，而不是寄存器映射，通常应优先考虑 `_Atomic`、临界区或锁，而不是只加 `volatile`。

##### static

不能在函数形参中使用静态变量；在块作用域中就对块可见，在文件作用域中就对文件可见

###### 1. 隐藏

对于函数来说static的主要作用是隐藏，在加上static之后，其他的源文件就看不见此文件中的函数和变量C

a.c文件

```c
char a = 'A'; // global variable
void msg() 
{
    printf("Hello\n"); 
}
```

main.c文件

```c
int main(void)
{    
    extern char a;    // extern variable must be declared before use
    printf("%c ", a);
    (void)msg();
    return 0;
}
```



###### 2. 把变量存储在静态存储区

存储在静态数据区的变量会在程序刚开始运行时就完成==初始化==，也是==唯一==的一次初始化。从作用上来说，依旧==近似于隐藏==。

静态存储区的变量有全局变量和static变量

```C
#include <stdio.h>

int fun(void){
    static int count = 10;    						// 事实上此赋值语句从来没有执行过
    return count--;
}

int count = 1;

int main(void)
{    
    printf("global\t\tlocal static\n");
    for(; count <= 10; ++count)						//for语句的特殊用法
        printf("%d\t\t%d\n", count, fun());    
    
    return 0;
}
```

###### 3. 默认初始化为0

当我们需要的一个数组或字符数组或者矩阵内大部分的数据都是0或要在字符数组末尾加\0时，可以定义成静态变量。

因为存储在静态存储区的数据的默认值都是0x00，包括全局变量和static变量

```C
#include <stdio.h>

int a;

int main(void)
{
    int i;
    static char str[10];

    printf("integer: %d;  string: (begin)%s(end)", a, str);

    return 0;
}
```



```c
int Hocus;
int magic();
int main(void)
{
	int Hocus;
}
int Pocus;
int magic()
{
	auto int Hocus;
}
```

###### 4. 所有class和struct中的static修饰的变量都是所有的对象共享同一个变量



##### const

```c
//使用const没问题的几种情况
const int nochange;

const int nochange_butinit = 15;

const int month[12] = {1,2,3,4,5,6,7,8,9,10,11,12};

```

有时候我们会使用到全局变量，同时不希望他被更改，所以全局变量一般可以加上const。

使用const保护数据

```c
//user.c
int sacred_data = 0;
void implementer(int x)
{
    sacred_data = x + 2;
}

//main.c
extern const int sacred_data;
void consumer(void)
{
    display(sacred_data);
}
```



##### enum常量

相当于值这整型数组，==只要能使用整型常量的地方就可以使用枚举常量==。

###### enum赋值

###### 默认值

``` c
enum kids {nippo, nino, catio, skiipy}; //catio的值就是2，整个数组就是0 1 2 3
```

###### 赋值

```C
enum levels {low = 100, medium = 500, high = 2000};
enum feline {cat, dog = 10, doll , doller}; //0 10 11 12
```

###### enum用法

使用enum是为了程序的可读性和可维护性，在switch中经常使用整数作为条件，但是1,2,3这些数字难以表示含义，使用enum赋值之后，在switch中就可以用blue,red等一系列有含义的字符表示数字



##### attribute

###### 非gcc编译器

```c
 #ifndef      __MEMORY_AT
    #if     (defined (__CC_ARM))
      #define  __MEMORY_AT(x)     __attribute__((at(x)))
    #elif   (defined (__ARMCC_VERSION) && (__ARMCC_VERSION >= 6010050))
      #define  __MEMORY_AT__(x)   __attribute__((section(".ARM.__AT_"#x)))
      #define  __MEMORY_AT(x)     __MEMORY_AT__(x)
    #else
      #define  __MEMORY_AT(x)
      #warning Position memory containing __MEMORY_AT macro at absolute address!
    #endif
  #endif

//调用
uint8_t blended_address_buffer[480*272*2] __MEMORY_AT(0xC0000000);
```

###### gcc编译器

修改链接文件(ld)

```C
 /* Program Entry, set to mark it as "used" and avoid gc */
  MEMORY
  {
      CODE (rx) : ORIGIN = 0x08000000, LENGTH = 1024k /* 1024KB flash */
      RAM1 (rw) : ORIGIN = 0x20000000, LENGTH =  192k /* 192K sram */
      RAM2 (rw) : ORIGIN = 0x10000000, LENGTH =   64k /* 64K sram */
      SDRAM (rw): ORIGIN = 0xC0000000, LENGTH = 8092k /* 1024KB sdram */
  }
  SECTIONS
  {
      ... /* 忽略其它内容 */
      .sdram : 
      {
          KEEP(*(.sdram_section))
      } >SDRAM
  }
```

定义一个宏

```C
#ifndef      __MEMORY_AT
    #define  __MEMORY_AT(x)     __attribute__((section(".#x")))
  #endif
//调用
uint8_t blended_address_buffer[480*272*2] __MEMORY_AT(sdram_section);
```

##### typedef

###### 与结构体

```c
typedef struct complex
{
    float real;
    float imag;
} COMPLEX;

typedef struct 
{
    double x;
    double y;
} RECT;

//以上两种都可以用，并且之后的定义就可以不用加上struct

COMPLEX comp;
RECT r1 = {3.0, 6.0};
```

###### 与类型

```c
typedef unsigned char BYTE;
//通过类似于上述的语句可以实现在不同系统的良好移植性
```

###### 与函数

```c
//FRP就是函数别名，因为去掉typedef之后他就是函数声明，以后使用都是直接用FRP
typedef char (*FRP())[5];

FRP *frp;
```

##### extern

含有static限定符的变量是不可以共享的

头文件中声明变量用于外部引用

```c
//源文件
int status = 0;

//头文件
extern int status;
```

直接在另一个文件中进行引用式声明

```c
//sort.c
//文件作用域，外部链接
int count = 0;

//main.c
extern int count;
```



##### #if #else #endif

表示如果符合了if后面的条件那就是if后面的语句有效，否则#else 后面的语句有效

``` C
　　#if defined(标识) //如果定义了标识

　　//要执行的指令

　　#else

　　//要执行的指令

　　#endif
```

##### #define

该指令有三种用法:

　　第一种是定义标识，标识有效范围为整个程序，形如#define XXX，常与#if配合使用；

　　第二种是定义常数，如#define max 100，则max代表100（这种情况下使用const定义常数更好，原因见注1）；

　　第三种是定义"函数"，如#define get_max(a, b) ((a)>(b)?(a):(b)) 则以后使用get_max(x,y)就可以得到x和y中较大的数（这种方法存在一些弊病，见注2）

​	注1：因为：const常量有数据类型，而宏常量没有数据类型。编译器可以对前者进行类型安全检查，而对后者只进行字符替换，没有类型安全检查，并且在字符替换时可能会产生意料不到的错误（边际效应）。

​	注2：例如get_max(a++, b)时，a++会被执行多少次取决于a和b的大小！所以建议还是用内联函数而不是这种方法提高速度。虽然有这样的弊病，但这种方法的确非常灵活，因为a和b可以是各种数据类型。

##### #undef

用来取消已定义的#define指令

##### #include

该指令指示编译器将xxx.xxx文件的全部内容插入此处。若用<>括起文件则在系统的INCLUDE目录中寻找文件，若用" "括起文件则在当前目录中寻找文件。一般来说，该文件是后缀名为"h"或"hpp"的头文件。

　　注意：<>不会在当前目录下搜索头文件，如果我们不用<>而用""把头文件名扩起，其意义为在先在当前目录下搜索头文件，再在系统默认目录下搜索。

#### 5. 指针

千万不能解引用未初始化的指针

#### 6. 数组

数组虽然使用上很类似于指针，但是要注意的是**指针没有加上const是可以修改的**，但是**数组所代表的地址是不能修改的相当于const char* const target[5] ;**

##### 赋值

```c++
#include <iostream>

int main(void)
{
	//第一种方式，指定赋值
	int month[12] = {[4] = 30, 50, 60, [1] = 40};
	//第二种方式，循环赋值
	int day[12];//必须指定数组大小
	for(int i = 0; i < 12; i++)
	{
		day[i] = i*i;
	}
	//第三种方式，初始化赋值，除了初始化的时候可以使用花括号赋值后续不能使用
	int counter[12] = {1,2,3,4,5,6,76};
    //第四种方式，函数赋值
    char target[3][20];
    while(i < 3 && s_gets(temp,size))
    {
    	strncpy(target[i], temp, 20);    
    }
    //第五种方式，指针赋值
    char *a = malloc(aizeof(char)*10);
    strcpy(a, "hello");
    //第六种方式malloc
    int n = 5;
    int m = 6;
    int *p = (int*)malloc(n*sizeof(int)); //一维数组
    int ar[n][m];//变长数组方式一
    int (*p2)[n];
    p2 = (int (*)[m]) malloc(n * m *sizeof(int)); //二维变长数组
    
    //几种无效的赋值方法
    month = day;//不允许
    month[12] = day[12];//数组下标越界
    counter[12] = {2,1,3,4};//无效
}
```

##### 编译器不检查下标使用是否得当

当定义了一个下标0-3的数组，但是对其-1下标写入数据时，程序可能不会报错，但是会错误改动其他地址上的变量，导致程序跑飞

##### 多维数组循环

```c++
#include <iostream>
#define YEARS 5
#define MONTHS 12

int main(void)
{
    //多维数组初始化,变长数组初始化
    int n = 5;
    int m = 6;
    int (*p2)[6];
    int (*p3)[m];
    p2 = (int (*)[6])malloc(n * 6 * sizeof(int))
    p3 = (int (*)[m])malloc(n * m * sizeof(int))
        
        
	const float rain[YEARS][MONTHS] = 
	{
		{4.3,4.3,4.3,4.34,4.3,4.3,4.3,4.3},	//太多了不列详细了
		{4.3,4.3,4.3,4.34,4.3,4.3,4.3,4.3},	
		{4.3,4.3,4.3,4.34,4.3,4.3,4.3,4.3},	
		{4.3,4.3,4.3,4.34,4.3,4.3,4.3,4.3},	
		{4.3,4.3,4.3,4.34,4.3,4.3,4.3,4.3}
	}
	for(int year = 0, int total = 0;year < YEARS; year++)
	{
		for(int month = 0, int subtot = 0; month < MONTHS; month++)
		{
			subtot += rain[year][month];
		}
	}
	return 0;
}
```

##### 数组作为函数形参

值得注意的是由于数组传入函数使用的是指针，所以会直接修改到原数组，所以如果数组内容不需要变化，那么最好直接定义为const

```c
/* 一维数组如何传入函数 */
//使用指针传入
void print_1d_array(int * arr, int n)
{
	for(int i = 0; i < n; i++)
	{
		printf("[%d]:%2d",i,arr[i]);
	}
}
//使用数组原型传入，本质上跟指针传入是一样的，但是要注意int arr[]这种写法的限制太多了
void print_1d_array(int arr[], int n) //如果传入arr[10]，里面的10会被忽略
{
	for(int i = 0; i < n; i++)
	{
		printf("[%d]:%2d",i,arr[i]);
	}
}

#define COLS 10
/* 二维数组如何传入函数 */
//使用数组原型传入，本质上跟指针传入是一样的，但是要注意int arr[]这种写法的限制太多了
void print_1d_array(int arr[][COLS], int raw) //如果传入arr[10]，里面的10会被忽略
{
	for(int i = 0; i < raw; i++)
	{
        for(int j = 0; j < COLS; j++)
        {
            printf("[%d][%d]:%2d",i,j,arr[i][j]);
        }
	}
}
//使用指针传入
void printMatrix(int **mat, int rows, int cols) {
    for (int i = 0; i < rows; i++) {
        for (int j = 0; j < cols; j++) {
            printf("%d ", mat[i][j]);
        }
        printf("\n");
    }
}

int main(void)
{
	const float rain[YEARS][MONTHS] = 
	{
		{4.3,4.3,4.3,4.34,4.3,4.3,4.3,4.3},	//太多了不列详细了
		{4.3,4.3,4.3,4.34,4.3,4.3,4.3,4.3},	
		{4.3,4.3,4.3,4.34,4.3,4.3,4.3,4.3},	
		{4.3,4.3,4.3,4.34,4.3,4.3,4.3,4.3},	
		{4.3,4.3,4.3,4.34,4.3,4.3,4.3,4.3}
	}
	
	const int old[] = {4,5,6,7,8};
	
	
	return 0;
}
```

##### 多维数组的解引用

```C
int arr[5][5] = 
{
	{1,2,3,4,5},
	{1,2,3,4,5},
	{1,2,3,4,5},
	{1,2,3,4,5},
	{1,2,3,4,5},
};
//几种使用方法，*与[]都是解引用的作用，&是取址的作用
arr //二维数组的首地址，是指针的指针，如果arr+1，就是要跳过5个int类型
*arr == arr[] == *&arr[] //二维数组某一个下标的地址，arr[2]+1就是跳过1个int类型
**arr == arr[][] == ***&arr == *&arr[][] //二维数组的某一个下标对应的数组值
```

#### 7. 存储类别

如果未初始化外部变量，则会被初始化为0

外部变量只能初始化一次，且不能再次赋值

static会让变量自动初始化为0

#### 8. 结构体

##### 结构体声明和定义初始化

```c
// 经典struct声明和定义初始化
struct book{
	int num,
	char name[100]
}

struct book redhat = {
	200,
	"redhat"
};
```

##### 结构的初始化器

初始化中可以指定变量，默认是按照声明中的顺序

如果初始化==静态存储期的结构，必须使用常量==；如果是自动存储期，可以不是常量

```c
#include <stdlib.h>
#include <time.h>
struct Point {
    int x;
    int y;
};

void test() {
    int a = 42;
    int b = time(NULL) % 100;

    // 局部结构体（自动存储期）→ 允许非常量
    struct Point auto_p1 = {a, b};           // ✔ OK：变量，运行时求值
    struct Point auto_p2 = {rand(), rand()}; // ✔ OK：函数调用
    struct Point auto_p3 = p1;               // ✔ OK：复制另一个结构体（p1 已初始化）
    static struct Point sp = {0, 0};      // ✔ OK

    printf("auto_p1 = (%d, %d)\n", auto_p1.x, auto_p1.y);
}
```

初始化中对同一个成员变量多次赋值，以==最后一次==为准

##### 结构数组

```c
struct book library[40];

library					//一个book结构的数组
library[2]				//一个数组元素，该元素是book结构
library[2].title		//一个char数组
library[2].title[4]		//char数组中的第五个字符
```

##### 结构体指针

.运算符优先级高于*运算符

```c
// 声明结构指针
struct guy * him;

struct guy fellow[2]={
	{{"ewan","villard"},
		"grill",
		"personal",
		68111
	},
	{{"rody","swill"},
		"tripe",
		"taldoard",
		4333299
	}
};

him = &fellow[0];
```

##### 结构体中的数组

```c
#define LEN 20
/* 两个定义方式都是在定义结构体中的数组 */
struct names{
    char first[LEN];
    char last[LEN];
};
struct pname{
    char * first;
    char * last;
}

//初始化，两种方式都没问题
struct names vepp = {"Tina", "ummer"};
struct pname tras = {"Brown", "Falling"};

//但是在未初始化的情况下，指针的方式由于编译器不会检查是否占用别的变量的内存，所以会造成系统崩溃。而指定数组的方式则不会造成系统崩溃
struct names accountant;
struct pname attorney;
scanf("%20s", accountant.last);
scanf("%s", attorney.last);

/* 安全的实现结构体中指针赋值 */
char temp[LEN];
s_gets(temp, LEN);
attorney.first = (char *)malloc(strlen(temp) + 1);
strcpy(attorney.first, temp);
free(attorney.first);
```



##### 传递结构到函数

```c
/* 传递结构地址
 * 优势：传递地址而地址大小固定，所以占用空间小
 * 劣势：可能会修改原值，所以这里一定要用const防止一些意外修改
 * 适用：大型结构体
 */
double sum_with_address(const strct funds * money)
{
	return(money->backfund + money->savefund);
}
/* 传递结构成员
 */
double sum_with_member(double backfund, double savefund)
{
	return(backfund + savefund);
}
/* 传递结构
 * 优势：符合程序员编写习惯，值拷贝传递所以可以保护变量不被修改
 * 劣势：由于是值传递，所以占用的空间是两倍
 * 适用：小型结构
 */
double sum_with_struct(struct fund x)
{
	return(x.backfund + x.savefund);
}


int main(void)
{
	struct funds stan = {
		4032,
		8543
	}
	
	sum_with_address(&stan);
    sum_with_member(stan.backfund, stan.savefund);
    sum_with_struct(stan);
}
```

##### 结构体互相赋值

相同结构体的结构可以互相赋值，如果结构体中有数组成员变量也可以成功。但是数组之间不可以互相赋值。

```c
struct name A = {"Ruth", "George"};
struct name B = A;
struct name C;
C = A;
```

##### 结构体嵌套

```c
/* 显示嵌套 */
struct names{
    char first[20];
    char last[20];
};

struct person{
    int age;
    struct names name;
};

/* 匿名嵌套 */
struct him{
    int age;
    struct {char first[20]; char last[20];};
};

struct him Tom = {
    90,
    {
        "Tom",
        "Glass"
    }
};
Tom.last = "Brown"; //可以直接访问
```

#### 9. 函数

##### 复杂函数声明

| 声明              | 含义                                                         |
| ----------------- | ------------------------------------------------------------ |
| `char *f()`       | 函数 `f` 返回 `char*`（指向字符的指针，通常用于字符串）      |
| `char (*f())[5]`  | 函数 `f` 返回 `char (*)[5]`（指向长度为 5 的字符数组的指针） |
| `char *(*f())[5]` | 函数 `f` 返回 `char *(*)[5]`（指向含 5 个 `char*` 的数组的指针） |
| `char (*f[5])()`  | `f` 是一个含 5 个元素的数组，每个元素是「返回 `char` 的函数指针」 |

##### 函数和指针

```c
//声明
void Toupper(char *);

void (*pt)(char *);

//赋值
pt = Toupper;

//使用
char mis[] = "nina";
pt(mis);
(*pt)(mis);//这种方式更常用
```

一般将函数指针使用在函数的形参中

```c
void show(void (*fp)(char *), char* str)
{
	(*fp)(str);
	puts(str);
}
```

#### 10. 位操作

##### 二进制数、位和字节

C语言用字节表示存储系统字符集所需的大小，所以C字节可能是8位、9位、16位等，但一般是8位。

描述存储器芯片和数据传输率中所用的字节指的是8位字节。

从右往左编号0~7,0是低位，7是高位。

如何表示有符号整数取决于硬件。但是现有的**所有ARM,risc-V处理器都是使用二进制补码来实际存储有符号数和无符号数**。

求一个二进制数的补码负数，分两步：

- **取反**：将原数的每一位二进制位反转（0 变 1，1 变 0），得到**反码**；
- 加 1：在反码的基础上再加 1，最终结果就是该数的补码负数。

###### int8_t的补码表示(-128-127)

| 十进制 | 补码（二进制） | 十六进制 | 关键说明                                                     |
| ------ | -------------- | -------- | ------------------------------------------------------------ |
| +127   | `0111 1111`    | `0x7F`   | 最大正数：2^7^−1                                             |
| +5     | `0000 0101`    | `0x05`   | 正数补码 = 原二进制                                          |
| 0      | `0000 0000`    | `0x00`   | 唯一零                                                       |
| –1     | `1111 1111`    | `0xFF`   | 全 1 → 常用于寄存器置位（但解释不同！）                      |
| –5     | `1111 1011`    | `0xFB`   |                                                              |
| –127   | `1000 0001`    | `0x81`   |                                                              |
| –128   | `1000 0000`    | `0x80`   | **最小负数**：−27=−128−27=−128，**无法用 +128 表示** → 常见溢出源 |

###### int16_t的补码表示(-32768-32767)

| 十进制 | 补码（二进制，高8位·低8位） | 十六进制 | 说明                                         |
| ------ | --------------------------- | -------- | -------------------------------------------- |
| +32767 | `0111 1111 · 1111 1111`     | `0x7FFF` | 最大正数：215−1215−1                         |
| +5     | `0000 0000 · 0000 0101`     | `0x0005` | 正数高位补 0                                 |
| 0      | `0000 0000 · 0000 0000`     | `0x0000` |                                              |
| –1     | `1111 1111 · 1111 1111`     | `0xFFFF` | 全 1                                         |
| –5     | `1111 1111 · 1111 1011`     | `0xFFFB` | **符号扩展**：8 位 `1111 1011` → 高 8 位补 1 |
| –32768 | `1000 0000 · 0000 0000`     | `0x8000` | 最小负数：−215−215                           |

##### C按位运算符

4个按位逻辑运算符都用于整型数据（包括char）。这也就意味着char类型被赋值相应的十进制或十六进制或二进制后都可以表示成相应的二进制然后按位运算。

&：按位与

~：按位反或二进制反码

|：按位或

^：按位异或（相同为0不同为1）

移位运算符<<、\>> 

移位运算符使用对象是无符号数时用0补位，使用对象是有符号数时用1补位

##### 位字段

```c
struct {
    int autfd:1;      		// 有符号1位
    unsigned int bldfc:1;  	// 无符号1位
} prnt;

prnt.autfd = 0;
prnt.bldfc = 1;
```

在位字段中，通过上述声明和定义可以定义每一位的长度，同时只能使用int、unsigned int、char类型，如果都是int类型那么就会存储在同一个int类型大小的内存空间(4字节，不论使用多少位)

在位字段中不允许声明的位数超过一个unsigned int的总位数，如果超过编译器会自动留下一个未命名的洞，所以可以用未命名的字段宽度填充洞。

```c
struct {
    int autfd:3;      		// 有符号3位
    unsigned int : 0;		// 将上下两个位分别存放在两个内存空间，自动填充前一个int留下的洞
    unsigned int bldfc:32;  // 无符号32位
} prnt;

prnt.autfd = 0;
prnt.bldfc = 1;
```

##### 对齐特性

头文件stdalign.h



#### 11. C预处理器和C库

预处理器是进行替换，值的运算发生在编译环节

##### 明示变量#define

有类对象宏，类函数宏。宏的名称中不允许有空格，只能使用字符、数字、下划线，而且首字符不能是数字。

```c
#define TWO 2
#define FOUR TWO*TWO
#define PX printf("X is %d.\n", x)
#define FMT "X is %d.\n"
#define OW "consistency is the last refuge of the unim\
aginative"s

int main(void)
{
    int x = TWO;
    PX;
    printf(FMT,x);
    printf("%s\n", OW); //偏好于使用这个
    printf("TWO: OW\n");
    return 0;
}
```

const与#define在C语言中的区别，在C++中情况不一样。C语言中宏定义可以用于常量表达式也就是右值用来给左值也就是变量赋值，但是const定义的变量不可以。在C++中两者都可以用来作为右值。

```c
#define LIMIT 20
const int LIM = 50;
static int data1[LIMIT];		//有效
static int data2[LIM];			//无效
const int MIN2 = 2*LIMIT;		//有效
const int MIN3 = 2*LIM;			//无效
```

宏的替换体分为两种类型，一种是字符型字符串一种是记号型字符串，记号型字符串以空格作为分隔符。

```c
#define SIX (2*3)
#define SIX (2 * 3)
```

宏中使用参数

类函数宏中可以传入参数，像这种用于值计算的类函数宏，==在替换体的两边一定要加上括号==，因为预编译器只负责替换，不加括号会导致计算错误。同时注意一定不要在宏中使用递增或递减运算，因为每一次调用都会加1或减1，但常规函数调用还是可以使用的，因为编译器会预先运算好然后再放入函数。

```c
#define SQUARE(X) ((X)*(X))
#define PR(X) printf("The result is %d.\n", X)
#define SQR(X) printf("square of X is %d.\n", ((X)*(X)))
z = SQUARE(2);
int x = 5;
PR(SQUARE(x+2));
PR(100 / SQUARE(2));
PR(SQUARE(++x));
```

###### 预处理器黏合剂:##

```c
#include <stdio.h>
#define XNAME(x) x ## n
#define PRINT_XN(n) printf("x" #n " = %d\n", x ## n);

int XNAME(1) = 14; 	// int x1 = 14;
PRINT_XN(1);		// printf("x1 = %d\n", x1);
```

###### 变参宏…和 _ _VA_ARGS__

头文件stdvar.h，要注意的是省略号只能代替最后的宏参数

```c
#define PR(X, ...) printf("Message " #X ": " __VA_ARGS__);
double x = 48;
PR(1, "x = %g\n", x);		// printf("Message 1: x = %g\n", x);
```

##### 宏和函数的选择

宏都是内联函数，而普通函数是调用函数，所以在循环中内联函数的开销会小于普通函数的调用，但是代码体积会膨胀。总的来说在嵌套循环中使用宏有助于提高效率

```c
// 安全的位操作宏（常用于寄存器配置）
#define SET_BIT(REG, BIT)   ((REG) |= (1U << (BIT)))
#define CLEAR_BIT(REG, BIT) ((REG) &= ~(1U << (BIT)))

// 在嵌套循环中配置 GPIO
for (int pin = 0; pin < 16; pin++) 
{
    if (need_enable[pin]) {
        SET_BIT(GPIOA->ODR, pin); // 无函数调用，直接汇编指令
    }
}
```

##### #include

<>表示优先搜索标准系统目录、“”表示优先在当前目录中搜索

###### 常见代码结构

name_st.h

​	存储宏定义

​	存储结构体声明

​	存储函数声明

name_st.c

​	存储函数定义

main.c

​	结构体对象初始化

​	调用函数

头文件中的基本信息：明示常量、宏函数、函数声明、结构模板定义、类型定义，下面是一个比较标准的头文件结构

```c
#ifndef NAMES_H_
#define NAMES_H_

#define SLEM 32

struct names_st
{
    char first[SLEM];
    char last[SLEM];
};

typedef struct names_st names;

void get_names(names *);
void show_names(const names *);

#endif
```



##### 其他指令

###### 从C预处理器角度看已定义

```c
#define LIMIT 1000			//LIMIT已定义
#define A(C) ((-C)*(C))		//A已定义
int q;						//q未定义
#undef LIMIT				//LIMIT未定义
```

###### 条件编译

###### #ifdef，#else，#endif

新的编译器支持缩减，如果是旧编译器只能左对齐所有的指令

```c
#ifdef MA
#include "hollo.h"
#else
	#include "mow.h"
#endif
```

条件编译用于编译调试打印

```c
#define CHECKING

int i = 0;
int total = 0;
for(i = 1; i < 4; ++i)
{
    total += 2 * i*i +1;
#ifdef CHECKING
	printf("total = %d", total);
#endif
}
```

###### #ifndef

```c
/* array.h */
#ifndef SIZE
#define SIZE 100
#endif

/* main.c */
#define SIZE 10
#include"array.h"
```

要注意有这种#ifndef一定要放到宏定义后面，才能使最新的修改生效，否则就会出现要尝试定义两次SIZE，这种方法可以用来编写一个小数组进行测试，测试完毕后，移除#define SIZE 10并重新编译，就不用修改数组本身大小。

###### #if、#elif

```c
#if SYS == 1
#include "a.h"
#elf SYS == 2
#include "b.h"
#endif
```

###### 预定义宏

```c
#include <stdio.h>
void why_me();

int main()
{
    printf("The file is %s.\n",__FILE__);
    printf("The date is %s.\n",__DATE__);
    printf("The TIME is %s.\n",__TIME__);
    printf("The version is %ld.\n",__STDC_VERSION__);
    printf("This is line %d.\n",__LINE__);
    printf("The function is %s.\n",__func__);
    return 0;
}

void why_me()
{
    printf("The function is %s.\n",__func__);
    printf("This is line %d.\n",__LINE__);
}
```

上述代码对应的输出是

The function is predef.c.

The date is Sep 23 2013.

The time is 22:01:08.

The version is 201112.

This is line 11.

The function is main

The function is why_me

This is line 21.



###### #line、#error

#line指令重置`__LINE__`和`__FILE__`宏报告的行号和文件名

```c
#line 10 "cool.c"
```

#error指令会输出该行所有的文本

```c
#error Not C11
```

##### 断言库

头文件#include <assert.h>

assert();如果符合括号中的条件则能够跳过这行语句，如果不满足则会输出括号中的内容来提示未满足标准

通过宏定义#define NDEBUG 可以控制assert的开启和关闭

#### 优先级

.运算符优先级高于*或/运算符

*优先级低于[]

*优先级低于()

函数中，*和前面的返回类型结合的优先级高于和函数名结合的优先级

函数的名字都是先跟右边结合认定是什么，在看左边内容是什么

&优先级低于==

| 优先级 | 运算符               | 名称                                     | 结合性    | 嵌入式典型用途                                               | ⚠️ 易错提示与建议                                             |
| ------ | -------------------- | ---------------------------------------- | --------- | ------------------------------------------------------------ | ------------------------------------------------------------ |
| **1**  | `()` `[]` `.` `->`   | 函数调用、数组下标、结构体成员、指针成员 | **左→右** | `GPIOA->ODR = 1;`<br>`uart_buf[i]`<br>`(*p).reg              | = BIT`                                                       |
| **2**  | `++` `--` (后缀)     | 后自增/自减                              | **左→右** | `buffer[idx++] = data;`                                      | ⚠️ 在中断/RTOS任务中慎用（非原子）<br>✅ 读-改-写操作建议用 `__atomic` 或关中断 |
|        | `()` (类型转换)      | 强制类型转换                             | **右→左** | `(uint32_t)ptr`<br>`(void(*)(void))0x20000000` (函数指针跳转) | ⚠️ 指针转整数需用 `uintptr_t`<br>✅ 寄存器地址映射：`(GPIO_TypeDef *)GPIOA_BASE` |
|        | `*` `&` (取值/取址)  | 解引用、取地址                           | **右→左** | `*pGPIO = 0xFF;`<br>`&TIM2->ARR`                             | ✅ 比特位操作前提<br>❌ 避免 `*p++ = val;` 不加注释（易读性差） |
|        | `+` `-` (单目)       | 正、负号                                 | **右→左** | `-offset`                                                    | 极少单独用负号，多用于常量初始化                             |
|        | `!` `~`              | 逻辑非、按位取反                         | **右→左** | `~GPIO_PIN_5` (清除某位)<br>`if (!flag)`                     | ⚠️ `~` 是**按位**取反！`~0x01 = 0xFE`（8位）<br>✅ 清位模板：`REG &= ~BIT_MASK;` |
|        | `++` `--` (前缀)     | 前自增/自减                              | **右→左** | `++counter;`                                                 | 比后缀效率略高（无临时值），但差异极小                       |
| **3**  | `*` `/` `%`          | 乘、除、取模                             | **左→右** | `freq = clk / prescaler;`<br>`addr % 4` (对齐检查)           | ⚠️ 除法/取模在无 FPU MCU（如 Cortex-M0/M3）**极慢**！<br>✅ 尽量用 `>>`/`&` 代替 `/2ⁿ`/`%2ⁿ` |
| **4**  | `+` `-`              | 加、减                                   | **左→右** | `ptr + offset`<br>`timer_val - last`                         | ✅ 指针算术基础<br>⚠️ 有符号/无符号混合加减易溢出（见下文）    |
| **5**  | `<<` `>>`            | 左移、右移                               | **左→右** | `val << 3` (×8)<br>`status >> 4` (取高4位)                   | ⚠️ **右移有符号数是算术移位（补符号位）！**<br>✅ 无符号移位：`((uint32_t)x) >> n`<br>❌ 禁止移位 ≥ 位宽（UB：`x << 32` for `uint32_t`） |
| **6**  | `<` `<=` `>` `>=`    | 关系比较                                 | **左→右** | `if (adc_val > THRESH)`                                      | ⚠️ 混合有/无符号比较 → 无符号提升，**负数变极大正数！**<br>✅ 编译器警告 `-Wsign-compare` 必开 |
| **7**  | `==` `!=`            | 相等性比较                               | **左→右** | `if (state == IDLE)`                                         | 同上，注意 `uint8_t` vs `int` 比较                           |
| **8**  | `&`                  | 按位与                                   | **左→右** | `REG & GPIO_PIN_3` (检测某位)<br>`val & 0x0F` (取低4位)      | ✅ 位检测/掩码基础<br>⚠️ 优先级低于 `==`！`if (x & MASK == 0)` ❌ → 应为 `if ((x & MASK) == 0)` |
| **9**  | `^`                  | 按位异或                                 | **左→右** | `REG ^= GPIO_PIN_5` (翻转位)<br>CRC 计算                     | 常用于 toggle GPIO                                           |
| **10** | \|                   | 按位或                                   | **左→右** |                                                              |                                                              |
| **11** | `&&`                 | 逻辑与                                   | **左→右** | `if (ptr && *ptr)`                                           | ⚠️ **短路求值**：`func1() && func2()` 中若 `func1()` 假，`func2()` 不执行<br>✅ 安全检查链 |
| **12** | \|\|                 | 逻辑或                                   | **左→右** |                                                              |                                                              |
| **13** | `?:`                 | 条件运算符                               | **右→左** | `flag ? ENABLE : DISABLE`                                    | ⚠️ 嵌套时加括号：`a ? b : (c ? d : e)`<br>✅ 简洁状态机赋值    |
| **14** | `=` `+=` `-=` `*=` … | 赋值、复合赋值                           | **右→左** | `REG = val;`<br>`counter += 1;`                              | ⚠️ `=` 优先级极低！`if (x = y)` 是赋值非比较（开 `-Wparentheses` 警告）<br>✅ 复合赋值更高效（单次访存） |
| **15** | `,`                  | 逗号运算符                               | **左→右** | `for (i=0, j=10; i<j; i++, j--)`                             | ⚠️ 函数参数中的 `,` 不是此运算符！<br>✅ 初始化多个变量（但可读性差，慎用） |

### C++

> 本章小结：嵌入式里使用 C++ 时，优先掌握混编边界、`inline`、构造/继承、虚函数和资源封装。后文书摘如果再次出现类似概念，以这里的总结为主。

#### 复习导航

建议按这个顺序回看：

1. 先看 `extern "C"` 与头文件边界，搞清楚 C/C++ 混编规则
2. 再看 `inline`，理解它是“优化建议”而不是强制承诺
3. 再看构造函数、继承和构造转发，理解对象初始化链
4. 最后看虚函数、纯虚函数、重载，区分静态多态和动态多态

如果是为了解项目中的类层次和驱动封装，优先看“继承构造函数”和“虚函数”。

#### 高频概念速记

- `extern "C"` 解决的是**链接名和 ABI** 问题，不是“让 C++ 变成 C 写法”
- `inline` 允许编译器内联，但编译器并不保证一定内联
- 构造函数继承能减少重复样板，但不等于所有初始化问题都会自动解决
- 函数重载发生在**同一作用域**，靠参数列表区分
- 虚函数解决的是“运行时根据对象真实类型分派行为”
- 纯虚函数更像“接口约束”，要求子类必须给实现

#### 常见易错点

- 以为加了 `inline` 就一定没有函数调用开销
- 混淆“重载”“重写”“隐藏”三个概念
- 子类新增成员后忘了同步处理构造函数链
- 头文件里只声明 `inline`，但定义不放到所有编译单元可见的位置
- 在嵌入式资源敏感场景里滥用虚函数、模板或异常，而没有评估代码体积

#### 典型代码导读

- `头文件格式&C++中引用C语句`：看混编边界
- `inline`：看哪些函数即使写成 `inline` 也不会真的内联
- `虚函数`：看运行时多态为何适合设备抽象
- `子类继承基类构造函数`：看子类如何减少重复构造样板并保持初始化链正确

#### 嵌入式里更稳的用法边界

- 优先用类做“资源边界”和“状态封装”，不要一上来就堆很深的继承层级
- C/C++ 混编处尽量只暴露 `extern "C"` 接口、句柄、回调和 POD 数据，避免把复杂 C++ ABI 直接扩散到 C 侧
- `new/delete`、异常、RTTI 先确认工具链选项和代码体积成本，很多量产项目默认会限制它们
- RAII 在嵌入式里仍然有价值，适合管理锁、临时关中断、句柄释放、外设上电/下电等“成对动作”
- 虚函数适合放在稳定抽象边界，热路径或高频小函数优先考虑静态分发，避免无谓的体积和时延开销

#### 常见排查顺序

- 链接报错或符号找不到：先查 `extern "C"`、头文件保护和声明/定义是否跨语言不一致
- 构造异常或对象状态不对：先查基类构造参数、成员初始化顺序、默认构造是否真的存在
- “重写没生效”：先区分是重载、重写还是隐藏，再确认基类函数是否 `virtual`
- 代码体积突然上涨：优先排查 `inline`、模板实例化、虚函数表、异常和 RTTI

#### 关键字

##### inline

> 说明：这一小节与前文 `### C++` 中的 `inline` 有明显重复。后续复习时，以 `### C++` 中的版本为主；这里保留书中原有语境，主要用于补充“为什么嵌入式里不应滥用内联”。

作用：内联函数作为 C++ 中的特性被用来降低函数调用开销，但要判断内联后的函数体大小是否值得展开；如果展开后的代码比一次正常调用更大，收益就未必成立

###### 内联函数无法内联的情况

###### 一、函数自身特性导致无法内联

这类场景下，函数本身的结构或特性与内联的设计初衷冲突，编译器直接拒绝内联：

1. **函数包含递归调用**：递归是自身调用自身的逻辑，编译器无法提前确定递归深度，无法将无限嵌套的调用展开为直接代码，因此递归内联函数必然不会被内联；
2. **函数包含复杂控制流**：若函数内有**循环（for/while/do-while）、switch 多分支语句、goto 跳转语句**等，编译器会判定其 “代码体复杂”—— 内联后会导致调用处代码量大幅膨胀，违背内联 “减少调用开销、提升执行效率” 的初衷，因此会放弃内联；
3. **函数存在非局部跳转**：包含`setjmp()`/`longjmp()`（C 语言）或异常抛出 / 捕获（C++）的函数，执行流程存在不可预测的跳转，编译器无法安全地将其代码内联到调用处，避免执行逻辑混乱；
4. **函数定义不满足 “单一定义规则（ODR）”**：内联函数要求**定义必须出现在所有调用它的编译单元中**（通常需将定义写在头文件），若仅在某一`.cpp`文件中定义、其他文件仅声明后调用，编译器在处理跨文件调用时无法获取函数体代码，自然无法内联。

###### 二、函数调用方式导致无法内联

函数本身符合内联条件，但调用时的形式让编译器无法完成展开：

1. **通过函数指针调用**：当内联函数的地址被赋值给函数指针，后续通过该指针调用函数时，编译器无法提前确定指向的具体函数（即使逻辑上唯一），只能通过**间接调用（地址跳转）** 执行，无法内联；
2. **跨编译单元的调用**：内联函数的定义若仅存在于 A 编译单元（如 A.cpp），B 编译单元（B.cpp）仅通过头文件声明调用该函数时，B 的编译器在编译阶段无法看到函数体代码，只能生成普通的跨文件函数调用，无法内联（解决方法：将内联函数定义写入头文件，让所有调用单元可见）。

## 二、嵌入式通用设计与开发

> 概述：强调项目框架、任务调度、驱动分层、模块化和 RTOS 的通用方法论。

### 嵌入式项目中的一般思想

> 本章小结：阅读陌生 SDK 时，建议固定路径为“启动入口 -> 板级初始化 -> 时钟链路 -> 单个外设样本 -> 任务调度/驱动分层”。先建立全局骨架，再钻局部细节。

#### 常用项目框架

如何去阅读，通过每一层级的Makefile作为切入口

[Makefile书写文档](https://seisman.github.io/how-to-write-makefile/functions.html)

sdk**代码学习路径**

1. 先找启动入口
   看 startup_xxx.s、Reset_Handler、SystemInit、main。
   目标：搞清楚“上电后第一批代码是谁”。
2. 再找板级初始化
   常见名字有 board_init、bsp_init、rt_hw_board_init、HAL_Init。
   目标：搞清楚“时钟、引脚、中断、堆、串口控制台”在哪一层配。
3. 单独追时钟
   不要一上来背时钟树，先只回答 3 件事：
   时钟源从哪来 -> 经过哪些 PLL/分频 -> 这个外设最终挂在哪条总线上。
4. 拿一个模块做样本
   推荐先选 UART 或 GPIO。因为它依赖少、现象直观。
   顺着“宏定义 -> 配置结构体 -> init 函数 -> 寄存器写入”一路追。
5. 文档按这个顺序读
   先 README / BSP 说明
   再 芯片参考手册的时钟章节
   最后 具体外设章节
   不要反过来。先看外设细节，通常会迷路。

#### 如何上手公司的SDK

    第一周：整体认知
    1. 看文档和架构图 - 先了解产品功能、硬件平台、软件架构
    2. 看目录结构 - 理解代码分层（App/BSP/HAL/Driver）
    3. 看构建系统 - Makefile/CMake/Keil 工程，知道怎么编译运行
    
    第二周：从 HAL 层入手
    
    - HAL 层通常是 CubeMX 生成，相对标准，容易理解
    - 看初始化流程：时钟配置、外设初始化顺序
    - 这层代码量少，能快速建立"系统如何启动"的概念
    
    第三周：看 BSP 层
    
    - 这是公司核心代码，体现硬件设计思路
    - 按模块逐个看：电源管理、通信接口、传感器驱动
    - 理解每个 BSP 模块提供的业务接口（不是底层实现）
    
    第四周：看 App 层业务逻辑
    
    - 理解 FreeRTOS 任务划分和调度
    - 看状态机、事件处理、数据流
    - 这层代码最复杂，但也是你未来主要工作的地方
    
    实用技巧
    
    - 跑起来再说 - 先让代码编译运行，再逐层深入
    - 从简单模块开始 - 先看按键、LED 这种简单的 BSP，再看复杂的
    - 边看边调试 - 用 printf 或调试器跟踪调用链
    - 问老同事 - 不懂的设计决策直接问，比自己猜高效

#### 常见项目开发流程

#### 常见项目调度代码示例

以下内容来源于[单片机裸机多任务与低功耗方案总结](https://blog.csdn.net/realTiX/article/details/157139887?spm=1001.2014.3001.5501%20%E5%BA%94%E8%AF%A5%E6%98%AF%E8%BF%99%E7%AF%87%E6%96%87%E7%AB%A0%E3%80%82)

##### 前后台

```c++
// 任务标志位
uint8_t flag_led1 = 0;
uint8_t flag_led2 = 0;
uint8_t flag_button = 0;

int main(void){
    while(1){
        // led1 闪烁任务，100ms 翻转一次
        if(flag_led1){
            // 翻转引脚电平
            gpio_toggle(led1_pin);
            // 清除标志位
            flag_led1 = 0;
        }

        // led2 闪烁任务，20ms 翻转一次
        if(flag_led2){
            // 翻转引脚电平
            gpio_toggle(led2_pin);
            // 清除标志位
            flag_led2 = 0;
        }

        // 按键检测任务
        if(flag_button){
            // 打印按键状态变化
            printf("Button state change\n");
            // 其他操作
            // ...
            
            // 清除标志位
            flag_button = 0;
        }

        // 其他任务
        // ...
    }
}

uint64_t systick_counter = 0;
// 系统嘀嗒中断，1ms 中断一次
void systick_handler(void){

    systick_counter ++;

    if(systick_counter % 100 == 0){ // led1 100ms 翻转一次
        flag_led1 = 1;
    }

    if(systick_counter % 20 == 0){ // led2 20ms 翻转一次
        flag_led2 = 1;
    }

    // 其他任务
    // ...
}

// 按键边沿中断
void exti_0_handler(void){
    flag_button = 1;
}

```



##### 软件多定时器（multi timer）

硬件定时器

```c++
int main(void){
    // 初始化硬件定时器
    timer_init(&timer1, 100, 0); // 100ms 周期，优先级 0
    timer_init(&timer2, 20, 1); // 20ms 周期，优先级 1
    // ...其他任务

    while(1){ // 主循环就相当于 rtos 的空闲（idle）任务
        // 这里还可以直接进入低功耗休眠，等中断唤醒
        system_sleep_until_interrupt();
    }
}

// 定时器1 中断服务函数，100ms 进入一次
void timer1_handler(void){
    gpio_toggle(led1_pin); // 翻转 led1 引脚
}
// 定时器2 中断服务函数，20ms 进入一次
void timer2_handler(void){
    gpio_toggle(led2_pin); // 翻转 led2 引脚
    // 中断内执行耗时操作也没关系，因为会被更高优先级的中断打断
}
// ...其他任务

```

软件定时器

```c++
struct task_stu {
    uint32_t period;    // 周期/重载值
    uint32_t val;       // 当前值
    uint8_t flag;       // 任务标志位

    void (*task_callback_function)(struct task_stu *self); // 任务回调函数

    struct task_stu *next; // 链表 next 指针

    // void *data; // 私有数据
};

// 链表头
struct task_stu _task_head = {.next = NULL};

// led1 闪烁任务
void task_cb_led1(struct task_stu *self);
struct task_stu task_led1 = {
    .period = 100,
    .val = 100,
    .flag = 0，
    
    .task_callback_function = task_cb_led1，

    .next = NULL
};

// led2 闪烁任务
void task_cb_led2(struct task_stu *self);
struct task_stu task_led1 = {
    .period = 20,
    .val = 20,
    .flag = 0,
    
    .task_callback_function = task_cb_led2,

    .next = NULL
};

int main(void){

    task_add(&task_led1); // 将任务一添加到链表中
    task_add(&task_led2); // 将任务二添加到链表中

    struct task_stu *pTask = _task_head.next;
    while(pTask != NULL){
        if(pTask->flag){
            pTask->flag = 0; // 运行标志位置零
            
            if(pTask->task_callback_function != NULL){
                // 调用任务回调函数
                pTask->task_callback_function(pTask);
            }
        }

        pTask = pTask->next;
    }
}

// led1 闪烁任务
void task_cb_led1(struct task_stu *self){
    gpio_toggle(led1_pin);
}

// led2 闪烁任务
void task_cb_led2(struct task_stu *self){
    gpio_toggle(led2_pin);
}

// systick 中断
void systick_handler(void){
    struct task_stu *pTask = _task_head.next;

    // 给链表中的每个节点当前计时值减一，判断是否需要运行
    while(pTask != NULL){
        if(-- pTask->val == 0){
            pTask->val = pTask->period; // 将当前值重置为重载值
            pTask->flag = 1; // 运行标志位置一
        }

        pTask = pTask->next;
    }
}

```



##### switch case 状态机

```c++
uint32_t get_systick(void);

float temp_val = 25.0;
uint8_t flag_temp_read_over = 0;

// 温度检测任务
void task1_get_temp(void){
    static uint32_t last_tick = 0;
    static uint8_t step = 0;

    switch(step){
        case 0: // 发起温度转换
            temp_trans(&my_temp_sensor); // 让温度传感器开始进行温度转换
            step = 1; // 进入转换等待状态
            last_tick = get_systick(); // 设置计时起始值

            break;

        // delay_ms(20);
        case 1: // 等待转换完成，相当于非阻塞延迟 20ms
            if(get_systick() - last_tick > 20){ // 转换需要 20ms
                step = 2; // 进入数据读取状态
            }

            break;

        case 2: // 转换完成
            // 读取转换好的温度
            temp_val = temp_read(&my_temp_sensor);
            flag_temp_read_over ++; // 温度读取完成，发布
            last_tick = get_systick(); // 设置计时起始值
            step = 3; // 进入数据读取状态
            
            break;

        // delay_ms(980);
        case 3: // 1s 后发起下一次转换，这里相当于非阻塞 delay 980ms
            if(get_systick() - last_tick > 980){ // 每秒发起一次温度读取
                step = 0; // 进入发起温度转换状态
            }

            break;
    }
}

void task2_display(void){
    static uint8_t last_flag_temp_read_over = 0;
    // ...其他显示内容

    if(last_flag_temp_read_over != flag_temp_read_over){ // 温度读取计数变化
        // 更新显示温度
        display_temp(temp_val);
        last_flag_temp_read_over = flag_temp_read_over;
    }

    // ...其他显示内容
}

void task3_print(void){
    static uint8_t last_flag_temp_read_over = 0;
    // ...其他打印内容

    if(last_flag_temp_read_over != flag_temp_read_over){ // 温度读取计数变化
        // 打印新温度值
        printf("temp update: %f\n", temp_val);
        last_flag_temp_read_over = flag_temp_read_over;
    }

    // ...其他打印内容
}

int main(void){

    while(1){
        task1_get_temp();   // 每秒读取温度任务
        task2_display();    // 显示数据任务
        task3_print();      // 打印数据任务
        // ...其他任务
    }
}

uint32_t systick;
// systick 中断，1ms 一次
void systick_handler(void){
    systick ++;
}

uint32_t get_systick(void){
    return systick;
}

```



##### OSAL(operating system abstraction layer，操作系统抽象层)

```c++
// task 对象结构体
typedef struct OSALTaskREC
{
    struct  OSALTaskREC  *next;
    pTaskInitFn          pfnInit;				// 任务初始化函数指针
    pTaskEventHandlerFn  pfnEventProcessor;	    // 任务事件处理函数指针
    uint8                taskID;				// 任务ID
    uint8                taskPriority;		    // 任务优先级
    uint16               events;				// 任务事件集
} OsalTadkREC_t;

// 可以通过 api 对某个任务设置事件
uint8 osal_set_event( byte task_id, uint16 event_flag );
uint8 osal_clear_event( uint8 task_id, uint16 event_flag );

OsalTadkREC_t *osalNextActiveTask( void )
{
  	OsalTadkREC_t  *TaskSech;

  	// Start at the beginning
  	TaskSech = TaskHead;

  	// When found or not
  	while ( TaskSech ) 
	{
        if ( TaskSech->events )
        {
		  	// task is highest priority that is ready
          	return  TaskSech;
      	}
      	TaskSech =  TaskSech->next;
  	}
  	return NULL;
}

void osal_start_system( void )
{
    uint16 events;
    uint16 retEvents;

    // 这里就是 osal 的主循环
    while(1){
        // 不断获取活跃任务
        TaskActive = osalNextActiveTask();
        if ( TaskActive ){
            HAL_ENTER_CRITICAL_SECTION();
            events = TaskActive->events;
            // Clear the Events for this task
            TaskActive->events = 0;
            HAL_EXIT_CRITICAL_SECTION();

            // 如果这个任务的事件集不为 0
            if ( events != 0 ){
                // Call the task to process the event(s)
                if ( TaskActive->pfnEventProcessor ){
                    // 调用任务回调函数
                    retEvents = (TaskActive->pfnEventProcessor)(TaskActive->taskID, events);

                    // Add back unprocessed events to the current task
                    HAL_ENTER_CRITICAL_SECTION();
                    TaskActive->events |= retEvents;
                    HAL_EXIT_CRITICAL_SECTION();
                }
            }
        }
    }
}

```



##### ltx 裸机调度器

大佬手搓的小型RTOS，开源网址：[ ltx 裸机调度器 V3]( https://gitee.com/TiX233/ltx#ltx-%E8%A3%B8%E6%9C%BA%E8%B0%83%E5%BA%A6%E5%99%A8-v3)

##### qp/c 事件驱动框架

[层次状态机qpc源码](https://github.com/QuantumLeaps/qpc)

b站讲解视频：

[事件驱动型编程和 QP/C 框架](https://www.bilibili.com/video/BV1YV3ve3EHf/?vd_source=3f7ff168b71f20fba06326d648b5fc95)

[【合集】QP状态机嵌入式编程](https://www.bilibili.com/video/BV125YQecETw/?vd_source=3f7ff168b71f20fba06326d648b5fc95)

[逐行硬核解析QP/C源码，提升嵌入式code认知](https://www.bilibili.com/video/BV1RaxvzBEPu/?vd_source=3f7ff168b71f20fba06326d648b5fc95)

##### protothreads (pt-thread) 宏协程

[pt-thread源码](https://dunkels.com/adam/pt/download.html)

[中文注释源码](https://github.com/Akagi201/protothreads)

b站讲解视频：[单片机 嵌入式 protothreads (pt-thread) 协程源码分析](https://www.bilibili.com/video/BV1sd4y1b7Rs/)

[单片机宏协程，介于状态机和RTOS之间的选择，三行代码零资源实现丝滑的多任务切换](https://www.bilibili.com/video/BV1CM411H7JJ/?vd_source=3f7ff168b71f20fba06326d648b5fc95)



#### 常用驱动框架

```
应用层
------------------------------------
设备驱动框架层(rt_thread/components/drivers/sdio/*)
	作用：给出抽象接口去配置
设备驱动层(hal_drivers/drv_sdio.c)
	作用：把抽象接口转换为实际的硬件配置
------------------------------------
硬件层

函数命名逻辑：rthw_sdio_irq_update
rthw两个对象分别是rt和hw(hardware)，sdio外设名，irq_update作用于外设中断
```

##### 学习路线

- 绘制对象之间的结构图，可以用xmind
- 思考每一个函数都要先弄明白使用的场景和功能，比如是从上到下，输入是谁，输出是谁


驱动框架--》设备的操作方法--》从每一个操作方法看进去，探究他所用到的函数参数--》研究每一个函数参数中会使用到的函数--》创建sdio主机mmcsd_alloc_host()--》mmcsd_change()激活主机

###### 配置一个IIC驱动的流程：

硬件IIC: 实例化总线设备--》实现总线设备操作方法--》注册IIC总线设备

###### SPI

<img src="assets/image-20260119160406889.png" alt="image-20260119160406889" style="zoom:33%;" />

SPI中会使用到的对象的框架图，其他的对象和函数，基本上是用来做初始化的和其他的发送操作的，全都是基于上面的这个模型的基础上的。同时一些赋值的代码思路就是直接给出固定的变量，然后定义好后，通过不同的busname进行赋值，来适应不同的平台

硬件：

软件：

#### 常见代码书写思想

##### struct

struct如果是大家都要使用的就要把定义写在头文件中，这样才是共享的

struct中使用函数指针，C 语言中函数名在赋值给函数指针时，会**自动（隐式）转换为指向该函数的指针**

```C++
/*使用函数指针是因为这里要集成各种硬件的驱动，不同芯片同一个外设配置的寄存器也是不同的
 *函数指针可以重新指向新的函数，如果使用函数就必须要用if区分硬件，这样写不美观
 */
struct rt_mmcsd_host_ops {
    void (*request)(struct rt_mmcsd_host *host, struct rt_mmcsd_req *req);
    void (*set_iocfg)(struct rt_mmcsd_host *host, struct rt_mmcsd_io_cfg *io_cfg);
    rt_int32_t (*get_card_status)(struct rt_mmcsd_host *host);
    void (*enable_sdio_irq)(struct rt_mmcsd_host *host, rt_int32_t en);
};

struct rt_mmcsd_host {
    struct rt_mmcsd_card *card;
    const struct rt_mmcsd_host_ops *ops;
    rt_uint32_t  freq_min;
    rt_uint32_t  freq_max;
    struct rt_mmcsd_io_cfg io_cfg;
    rt_uint32_t  valid_ocr;
};
```

##### 指针

```c
const char *name;
name = &'A';
```

##### class

在头文件中，书写整个class的结构，并且写函数声明和变量声明。在源文件中书写函数定义，同时注意函数前要加上作用域。

##### HAL层设计思想

```c
typedef struct
{
	uint16_t width;
    uint16_t height;
    uint16_t id;
    uint8_t dir;
    uint16_t wramcmd;
    uint16_t setxcmd;
    uint16_t setycmd;
}_lcd_dev;

/* extern写在lcd.h */
extern _lcd_dev lcddev;
```

##### 资源受限环境下的优化策略

受限内存大小下，使用分块处理区域数据而不是单个数据发送，能够成倍的加快传送速度，但是同时也要注意避免一次性分配过大内存。同时分配内存之后一定要经过释放内存的函数，避免内存泄漏。

使用移位运算符和位操作符，而不是直接使用除法和mod，使用整数算法代替浮点算法，这个方法牵扯到算法的应用。

##### 模块化设计和接口设计

接口设计原则：

- 简洁性 ：API函数参数少且清晰
- 一致性 ：命名规范统一（lcd_前缀）
- 可扩展性 ：通过结构体参数支持未来扩展

##### RTOS集成思想





#### 嵌入式常见命令规则

##### 宏定义

基础规则：`MODULE_功能_参数` 或 `功能_参数_值`；全大写。

##### 变量/常量名

基础规则：`作用域(可选)_类型(可选)_用途`，局部变量精简，全局变量加模块前缀；全小写。

##### 函数名

基础规则：`模块_动作_对象` 或 `动作_对象_参数`，动词在前（如 `init`/`set`/`get`/`send`/`recv`/`config`）；全小写。

##### 类/结构体/enum名

基础规则：`模块+功能` 或 `设备类型`，简洁且体现用途；首字母大写，后续单词首字母大写，避免下划线。

##### 常用别名前/后缀

##### _t

代表对这个变量有使用typedef struct mailbox * mailbox_t 进行取别名的代码，是因为让别人知道这是操作块

##### HandleTypeDef

handle这种叫做控制块

##### 行业通用前缀：

| 前缀 |        含义        |      示例       |
| :--: | :----------------: | :-------------: |
|  g_  |      全局变量      |  g_uart_tx_cnt  |
|  s_  | 静态变量（文件内） |   s_timer_cnt   |
|  p_  |      指针变量      |    p_rx_buf     |
|  b_  |   bool/bit 变量    |  b_tx_complete  |
| rt_  | rtthread的相关接口 | rt_usart_config |

### RTOS开发文件创建过程

> 本章小结：这部分偏“上手路径”和“初始化时机”。复习时重点记任务创建、启动顺序、中断进入/退出约束，以及哪些 API 能在调度器启动前调用。

#### 复习导航

建议按这个顺序回看：

1. 先理解“任务、调度器、中断、堆栈”这四个核心概念
2. 再看 FreeRTOS 的任务创建和最小运行模型
3. 再看 RT-Thread 的初始化宏、导出机制和启动时机
4. 最后看不同工具链和移植路径的差异

如果是为了排查问题，优先判断问题属于：

- 任务没创建成功
- 调度器没启动
- 中断上下文里做了不该做的事
- 初始化函数放错了时机

#### 高频概念速记

- 任务不是函数替代品，而是“被调度执行的长期上下文”
- 堆栈大小不足是 RTOS 中非常高频且很隐蔽的问题
- 中断上下文和任务上下文不是同一个执行环境
- 初始化时机比 API 本身更重要，很多问题是“调用太早”而不是“接口错了”
- RT-Thread 的导出宏本质是“编译放段 + 链接收集 + 运行遍历”

#### 常见易错点

- 在中断里直接做阻塞操作或调用不适合中断上下文的 API
- 任务函数能跑，但忘了保存任务句柄或堆栈配置不合理
- 把板级初始化、驱动初始化和调度后逻辑混在一起
- 以为 RTOS 问题都在任务函数里，忽略了启动顺序和 hook / export 宏
- 只记 API 名，不记“能在哪个阶段调用”

#### 典型代码导读

- `FreeRTOS` 的 `xTaskCreate` 示例：看任务函数、句柄和参数结构
- `RTThread` 的 `INIT_BOARD_EXPORT` / `rt_components_init()`：看初始化时机和放段机制
- `中断` 小节：看 `rt_interrupt_enter` / `rt_interrupt_leave` 的使用边界
- `总结` 小节：看实际移植路径为何比工具本身更重要

#### ST官方

##### 1.学习网址

https://www.stmcu.com.cn/Designresource/list/STM32%20MCU/firmware_software/firmware_software

STM32官方代码例程网址

https://www.st.com/en/embedded-software/stm32-standard-peripheral-libraries/products.html?querycriteria=produ%20ctId=LN1939

STM32官方网址下载固件包

https://www.rt-thread.org/document/site/#/rt-thread-version/rt-thread-standard/tutorial/quick-start/stm32f103-simulator/stm32f103-simulator

如何使用keil仿真环境仿真STM32F103运行RTthread，Keil.STM32F1xx_DFP.2.3.0仿真需要先安装这个包





#### FreeRTOS

##### 1.学习网址

https://blog.csdn.net/qq_45396672/article/details/120877303
cubemx freertos

https://blog.csdn.net/m0_37895576/article/details/120435482
freertos在stm32上移植

https://www.cnblogs.com/iot-dev/p/11681067.html
FREERTOS移植教程，这个是移植内核的，移植之后里面有的文件都可以使用

##### 2.创建任务

###### 2.1动态任务

```C
static TaskHandle_t xTaskHandle_1 = NULL;

// 任务函数签名固定为 void (*)(void *)
static void TaskFunction_x(void *pvParameters)
{
    for (;;)
    {
        /* 任务主体 */
        vTaskDelay(pdMS_TO_TICKS(100));
    }
}

static void AppTaskInit(void)
{
    BaseType_t ret = xTaskCreate(
        TaskFunction_x,
        "task_x",
        256,
        NULL,
        tskIDLE_PRIORITY + 1,
        &xTaskHandle_1
    );

    if (ret != pdPASS)
    {
        /* 这里通常表示堆不足或任务参数不合理 */
    }
}
```

参数速记：

- `TaskFunction_x`：任务入口函数
- `"task_x"`：任务名称，方便调试定位
- `256`：栈深度；很多移植里单位不是字节，而是 `StackType_t` 个数
- `NULL`：传给任务的参数
- `tskIDLE_PRIORITY + 1`：任务优先级
- `&xTaskHandle_1`：返回任务句柄，后续可用于挂起、恢复、删除

创建失败先看：

- 返回值是不是 `pdPASS`
- `heap_x.c` 是否匹配当前项目的动态分配方式
- 栈深度是否过小，尤其是任务里用了 `printf`、协议栈接口或大数组
- 高优先级任务里是否缺少阻塞点，导致系统表现得像“其他任务没跑起来”

如果只是为了记 API 原型，可以记这一版：

```c
BaseType_t xTaskCreate(
    TaskFunction_t pxTaskCode,
    const char * const pcName,
    const configSTACK_DEPTH_TYPE usStackDepth,
    void * const pvParameters,
    UBaseType_t uxPriority,
    TaskHandle_t * const pxCreatedTask
);
```



#### RTThread

##### 学习网址

RT thread studio 里面按F1可以看到有RTThreadAPI手册

[rtthread移植](https://blog.csdn.net/weixin_42717898/article/details/98850602)

[rtthread官方教程安装env环境](https://club.rt-thread.org/ask/article/af8952fcf0ca464b.html)

[rtthread官方教程使用env](https://www.bookstack.cn/read/RT-Thread-tool/1.md)

[MDK项目的导入，即先使用keil进行手动移植，导入后可以使用RTS进行开发](https://docs.rt-thread.org/#/development-tools/rtthread-studio/um/studio-user-manual?id=mdk-%e9%a1%b9%e7%9b%ae%e5%af%bc%e5%85%a5)

这是官方文档，但是我感觉比较鸡肋，因为之前的开发都是使用keil

[野火的rtthread移植教程](https://doc.embedfire.com/rtos/rtthread/zh/latest/application/porting_to_stm32.html)

##### 初始化时机速记

- `INIT_BOARD_EXPORT`：放板级硬件初始化，如时钟、GPIO、串口、I2C 这类调度前就要可用的部分
- `INIT_DEVICE_EXPORT`：放设备驱动注册或更靠后的硬件初始化
- `INIT_COMPONENT_EXPORT` / `INIT_ENV_EXPORT`：放组件、中间件、协议栈等更高层初始化
- 依赖线程、延时、信号量、消息队列的逻辑：放到调度器启动之后，不要塞进过早的导出宏
- 记住核心原则：不是“能编过去就能放这里”，而是“这个阶段依赖的运行环境是否已经就绪”

##### 运行框架

![image-20251227143741476](/images/notes/image-20251227143741476.png)

初始化函数中会调用INIT_BOARD_EXPORT(fn)，如 INIT_BOARD_EXPORT(rt_hw_usart_init)

rt_components_init() 之所以能执行对应级别的导出函数，是因为：

1. 编译时：宏会把函数指针放入特定的 `.rti_fn.x` 段
2. 链接时：链接器脚本收集这些段，并定义段边界符号
3. 运行时：初始化框架遍历这些段，依次执行注册进去的函数指针

要注意的是，有些宏接口执行时机仍然很早。例如依赖板级硬件就绪的 I2C 初始化，适合放在 `INIT_BOARD_EXPORT(fn)`；而延时、线程切换、信号量等依赖调度器的动作，要等调度器启动之后才能调用

![image-20251227144859793](/images/notes/image-20251227144859793.png)

##### 中断

如果有中断嵌套，需要使用rt_interrupt_enter和rt_interrupt_leave，在这两种中间去书写嵌套的中断函数

#### 总结

##### 代码上手学习思路

拿到之后先把他裁成最小系统，然后去添加其他的外设模块

目前有两种方案移植RTthread

##### 实战排查顺序

- 能启动但外设不工作：先看板级初始化是否真的在调度前完成
- 能进 `main` 但任务不跑：先看调度器是否启动、空闲任务是否创建成功
- 中断触发后系统异常：先看 `rt_interrupt_enter()` / `rt_interrupt_leave()` 是否成对
- 延时、信号量、消息队列行为异常：先确认调用时机是不是已经晚于调度器启动
- 组件初始化顺序不对：回到导出宏级别和 `.rti_fn.x` 放段顺序去看

##### 第一种

直接使用RTthread进行创建，之后的开发都是使用RTthread Studio进行开发

个人观点

缺点：不方便进行移植，因为大部分厂家与keil的合作已经很成熟，同时用户已经习惯使用keil进行开发

优点：不需要学习使用env，sonconfig等，创建开发文件的流程可视化，非常简单

##### 第二种

手动修改bsp文件进行开发文件的修改，先使用STM32cubeMX进行裸机程序的编写，再手动修改BSP

个人观点

缺点：由于缺少一个官方的教程所以对于小白来说很难入门，而且没有可视化，所以就导致学习成本较高

优点：深化对于芯片的理解，移植很方便，并且在引脚需要修改时也非常的简单

### 嵌入式调试思维

> 本章小结：高效调试的核心不是“多试几个办法”，而是“先记现象 -> 再提假设 -> 单变量验证 -> 记录根因和修复方式”。

#### 调试通用过程

- 解决问题进行行动之前，先思考，并制定计划

​		写下已经观察到的和可能的原因，将假设系统正常时期望观察到的和实际观察到的进行书面记录。

- 深入阅读和理解数据手册

​		未能全面理解设计工作时嵌入式系统能够出现缺陷的主要原因。

- 相信奥卡姆剃刀原则

​		首先从简单的可能性入手，然后再向更精妙的问题前进。

- 进行差异测试

​		决不能一次改变一个以上的变量，也绝不能抱有侥幸心理认为多个解决方法中一定有一个有效而同时实施。

- 进行后续工作之前要考虑最佳方法

​		两个方面去思考：第一速度最优，第二全局最优。

- 记录缺陷

​		除非能从缺陷中汲取教训，否则无法实现持续性的改进。保持记录，针对缺陷及其原因的记录是无价之宝。

#### 调试工具

JTAG适配器加上连接器，适配器就是STLINK这些，连接器就是片上的引脚，同时需要在keil这样的IDE中打开debugging模式



#### 4. 调试嵌入式硬件的最佳实践

##### 4.7 了解你的工具

如果总是忙于工作而不打磨自己的工具，那么就只能怪自己没挺过下一轮裁员

要对被观察电路和观察电路的工具之间的关系有一定思考

工具都是有精确度和分辨率的，同样使用工具也要注意工具本身自带的电阻

##### 4.8 微处理器设计最佳实践

设计PCB需要考虑的问题：

设计电路板的时候要考虑布置可以轻松检测的接地引脚或焊盘。

为了防止测量工具本身影响到电路，可以使用缓冲门(两个非门串联，形成电路隔绝)，但会造成同步损失

一二层的PCB成本最低，但是高速信号要在接地层上传输，建立恒定阻抗传输线，所以高速信号板需要4层板

板上信号导线的静态和动态电学特性。

给定导线电路条件下的导线宽度：单位面积的铜电阻=铜的电阻率x导线长度/导线横截面积

<img src="assets/9a14fb52cd7551a00c0f243b80918eb1.jpg" alt="9a14fb52cd7551a00c0f243b80918eb1" style="zoom: 33%;" />

上图是三种端接的方式，都是用来消除反射对信号传输的影响，问题是都会造成功率损耗。

微处理器中有模数转换器和放大器，这些都是数字电路的部分，由于数字电路会存在电压的跳变，比如GPIO从低电平切换到高电平，这个过程中会带来电流的上升，由于大于模拟阈值的数字切换带来的接地弹跳(模数转换器的参考电平使用的是芯片GND引脚，这时GND的电压受到影响会变高)导致精确度降低。

在接地层设计的时候精度要求高的话要设计独立的模拟层和数字层。

隔热焊盘可以让焊盘冷却的更慢。

在靠近电源输入接头处放置一个10uF的电解电容，在VCC输入引脚附近使用一个0.1uF的陶瓷电容。

##### 4.9 本章小结

介绍一些印刷电路板硬件设计的皮毛

#### 5. 嵌入式设计与调试工具概览

调试工具的目的：提供系统内部运行的可视化。观察到导致事件陷入失效模式的事件序列，并且看到事件错误出现后的结果，以及它对系统其他部分的破坏程度。

##### 调试器

需要有一个目标系统来与调试器交互，若目标系统上不存在需要的硬件实体，那么需要用软件模拟。

##### 软硬件协同调试

两种方式仅限于主机环境的调试、拥有某种目标系统时的调试。

拥有某种目标系统时的调试

调试器分为两部分：一部分在主机上一部分在目标系统上

在目标系统上的调试器被称为调试内核，需要实现的运行控制部分包括：

- 检查/修改内存或寄存器
- 单步执行
- 设置断点
- 运行到断点
- 加载代码

调试内核的一般性限制：实时操作系统会进行任务切换而单步运行要求不能够频繁换任务。如果中断系统不够灵活，硬件本身的中断会失效因为调试内核会接管中断。代码在ROM内存外执行就不能设置断点，如果是在ROM是FLASH就可以得到缓解因为可以重复写入。

## 三、ARM、硬件与外设

> 概述：关注处理器体系、外设配置和底层硬件理解，适合作为芯片和板级开发的知识底座。

### ARM编程

> 本章小结：ARM 范围很大，复习优先级建议是“异常/中断 -> 寄存器模型 -> 存储系统 -> 启动流程 -> 指令细节”，避免一开始陷入零散指令记忆。

#### **阶段一：打下坚实的ARM体系结构与编程基础**

**目标**：理解ARM编程模型，掌握核心指令集和汇编语言。



- **核心资源**：《ARM体系结构与编程（第2版）》第1-4章。

- 学习要点

  1. **ARM编程模型**：处理器工作模式（User, FIQ, IRQ等）、寄存器组（通用寄存器、PC、LR、SP、CPSR/SPSR）。

  2. **异常与中断机制**：理解异常向量表、异常处理流程（保存现场、处理、恢复现场）。这是固件开发的基石。

  3. ARM指令集

     ：重点掌握加载/存储指令（LDR/STR）、数据处理指令（MOV, ADD, SUB, CMP）、分支指令（B, BL）。理解条件执行。

     

  4. **寻址方式**：立即数寻址、寄存器寻址、寄存器间接寻址、基址变址寻址等。

  5. 汇编语言程序设计

     ：学习ARM汇编语法、伪指令（如LDR伪指令）、伪操作。



##### ARM编程模型

###### ARM处理器的7种运行模式：usr, fiq, irq, sve, abt, und, sys

![image-20260205141929525](/images/notes/image-20260205141929525.png)

除了用户模式外，其他模式都可以访问系统所有资源、任意进行处理器模式切换

除了用户模式、系统模式之外其他模式统称异常模式

每一种异常模式都有一组对应的寄存器、系统模式和用户模式使用相同的寄存器组

###### **ARM寄存器**

共有37个寄存器，31个通用寄存器，6个状态寄存器，下图是各模式下可见的寄存器

![image-20260205142905403](/images/notes/image-20260205142905403.png)

通用寄存器分类：未备份寄存器(R0-R7)，备份寄存器(R8-R14)，程序计数器PC

未备份寄存器在所有的处理器模式下都是指同一个物理寄存器

备份寄存器，R8-R12对应了2个物理寄存器，分别对应使用于异常模式和非异常模式；R13-R14对应了6个物理寄存器，每一个异常模式都有对应的一个，同时用户模式和系统模式共用一个

对于ARMv4以及更高的版本，程序必须保证写入R15寄存器的地址值的bits[1:0]为0b00；否则将会产生不可预知的结果。

程序状态寄存器与备份程序状态寄存器的位格式

![image-20260205162204768](/images/notes/image-20260205162204768.png)

###### ARM体系的异常中断

异常中断类型：复位，未定义的指令，软件中断，指令预取中止，数据访问中止，外部中断请求，快速中断请求

![image-20260205163245020](/images/notes/image-20260205163245020.png)

异常中断响应过程：1.CPSR赋值给SPSR，2.重新设置CPSR，关闭IRQ中断，如果进入FIQ,则关闭FIQ中断，3.将lr_mode设置成返回地址，4.将中断向量地址赋值给PC，5.SPSR赋值给CPSR，6.lr_mode赋值给PC

###### ARM体系中的存储系统









#### **阶段二：深入理解系统核心机制与开发工具链**

**目标**：掌握固件运行的环境和构建工具。

- 核心资源

  ：

  - 《ARM体系结构与编程》第5、11章（存储系统、连接器）。

  - 《ARM64体系结构编程与实践》第1、2、8、9、10章。

    

- 学习要点

  ：

  1. **内存管理与MMU（针对Cortex-A）**：理解虚拟地址与物理地址的概念，页表的作用。对于没有MMU的Cortex-M，则重点理解内存映射（Memory Map）。

  2. **编译与链接过程**：理解预处理、编译、汇编、链接各阶段的作用。

  3. 链接脚本（Linker Script）

     ：

     这是固件工程师的必修课

     。掌握如何通过链接脚本定义程序在内存中的布局（哪些代码放在Flash，哪些数据放在RAM），理解加载地址（LMA）和运行地址（VMA）的区别。

     

  4. 启动代码（Bootloader/Startup）分析

     ：结合《ARM64体系结构编程与实践》第2章的

     ```
     BenOS
     ```

     启动代码和文档中

     ```
     Linux
     ```

     启动代码片段，学习如何初始化栈、清零BSS段、跳转到C语言主函数。这是任何固件的起点。

     

  5. **GNU工具链**：熟悉`gcc`、`as`、`ld`、`objcopy`、`objdump`等工具的基本用法。

  6. **内嵌汇编**：学习在C代码中嵌入汇编的方法，用于执行特殊指令或优化关键段。

#### **阶段三：动手实践与特定平台深入**

**目标**：在真实或模拟硬件上进行开发，深化对特定体系结构的理解。

**路径A：针对ARM64/Cortex-A（高性能应用，Linux/复杂OS）**

- 核心资源

  ：《ARM64体系结构编程与实践》全书，尤其是其实验部分。

  

- 学习要点与实践步骤

  ：

  1. 搭建实验环境

     ：按照第2章，使用树莓派4B或QEMU搭建开发与调试环境。

     

  2. **外设驱动实践**：从最基础的“点亮LED”或“串口打印”开始。理解芯片手册，掌握内存映射I/O（MMIO）的编程方式，即通过读写特定物理地址的寄存器来控制硬件。

  3. 中断处理实践

     ：实现一个定时器中断。深入理解GIC（通用中断控制器）的配置、中断服务程序（ISR）的编写、现场保存与恢复。这是实现异步事件处理的关键。

     

  4. 系统集成实践

     ：尝试完成一个简单的“小型OS”项目（如书中的

     ```
     BenOS
     ```

     ），实现以下模块：

     - **异常向量表初始化**。

     - **UART串口驱动**，用于输出调试信息。

     - **中断控制器（GIC）驱动**。

     - 内存管理

       ：实现简单的页表管理（恒等映射）并开启MMU和Cache。

       

     - **进程管理**：实现简单的多任务调度（协作式或抢占式）。

     - **系统调用**：实现简单的`svc`机制。

### 嵌入式外设配置checklist

> 本章小结：外设配置最重要的是形成 checklist 思维。时钟、引脚、触发源、DMA/中断、缓冲区、量化精度、校准和异常处理缺一不可。

#### ADC工程

##### **ADC 工程 Checklist**

| 检查层级          | 要确认什么                                   | 你这个工程的现状                                             | 风险                                | 建议                                   |
| :---------------- | :------------------------------------------- | :----------------------------------------------------------- | :---------------------------------- | :------------------------------------- |
| CubeMX 配置       | .ioc 里是否真的启用了 ADC1 和对应引脚        | 根据当前文件推断，[CubeMX_Config.ioc](app://-/index.html?hostId=local) 里看不到 ADC 项 | 生成代码和当前配置可能不一致        | 先确认 .ioc 是否为最新源文件           |
| HAL 引脚初始化    | GPIO 是否被配成模拟输入                      | [stm32f4xx_hal_msp.c](app://-/index.html?hostId=local) 里仍有 PA0 -> ADC1_IN0 | 可能是历史残留代码                  | 如果保留 ADC，就让 .ioc 与生成代码一致 |
| RT-Thread Kconfig | 是否开了总开关和实例开关                     | [libraries/Kconfig](app://-/index.html?hostId=local) 规定 BSP_USING_ADC 下还要单独开 BSP_USING_ADC1 | 只开总开关还不够                    | 菜单配置里同时打开 ADC 和 ADC1         |
| 生成宏            | 宏是否真的写进 rtconfig.h                    | [rtconfig.h](app://-/index.html?hostId=local) 里只有 RT_USING_ADC、BSP_USING_ADC，没有 BSP_USING_ADC1 | 应用层可能找不到 adc1               | 编译前先看生成宏                       |
| 构建脚本          | drv_adc.c 是否进入编译                       | [SConscript](app://-/index.html?hostId=local) 里只要 RT_USING_ADC 就会编译 drv_adc.c | 文件编进去了，不代表实例会注册      | 别把“编译通过”误当成“设备可用”         |
| 驱动注册          | adc1 是否被 INIT_BOARD_EXPORT 注册           | [drv_adc.c](app://-/index.html?hostId=local) 里只有定义了 BSP_USING_ADC1/2/3 才会真正生成注册逻辑 | rt_device_find("adc1") 可能失败     | 这是当前工程最值得先排查的一点         |
| 采样模式          | 是单次、连续、DMA 还是定时器触发             | [adc_config.h](app://-/index.html?hostId=local) 当前是 12bit + 软件触发 + 非连续 + 非DMA | 不适合高频严格定频采样              | 慢速传感器可先用，波形采样要升级       |
| 模拟前端          | 输入是否越界、源阻抗是否过高、是否有 RC/缓冲 | 工程文件里看不到前端电路，只能从软件侧推断                   | 高阻、噪声、过压都会让 ADC 表现异常 | 做高精度前先定电路约束                 |
| 标定与换算        | Vref 是否真实、是否做校准                    | [drv_adc.c](app://-/index.html?hostId=local) 直接返回 3300mV | 真实电压换算会有系统误差            | 高精度项目不要把 3.3V 当绝对真值       |
| 数据处理          | 均值、中值、滑动平均、过采样是否合适         | 目前我给你的示例是最基础均值                                 | 高频信号会被均值“抹平”              | 根据目标信号选算法，不要默认均值       |

| 参数                | 你要先知道什么                   | 这块板子的已知条件                 | 常用确定方法                                                 |
| :------------------ | :------------------------------- | :--------------------------------- | :----------------------------------------------------------- |
| sample_hz           | 目标采样率                       | 你前面举例是 20kHz                 | 先由信号带宽反推，采样率 >= 信号最高有效频率的 2 倍 工程上通常再留 2~5 倍余量 |
| TIMx PSC/ARR        | 定时器输入时钟                   | TIM3 时钟是 84MHz                  | 用 Fs = Ftim / ((PSC+1)(ARR+1))                              |
| SamplingTime        | 信号源阻抗、噪声、速度目标       | 当前工程默认 F4 是 112 cycles      | 高阻/高精度取长，低阻/高速可取短                             |
| ADC clock           | ADC 内部工作频率                 | 当前配置 PCLK2/4 = 84MHz/4 = 21MHz | 先满足芯片限制，再看吞吐                                     |
| DMA buffer len      | 每次想处理多少点、能接受多大延迟 | 取决于你的算法                     | 按“块处理周期”和 RAM 算                                      |
| 线程优先级/中断策略 | 后处理有多重                     | RT-Thread 环境                     | ISR 轻、线程重                                               |

##### ADC配置流程

**1. 先定采样率 sample_hz**
核心规则不是“我想配多少就配多少”，而是：

```
采样率 >= 信号最高有效频率的 2 倍 工程上通常再留 2~5 倍余量 
```

例子：

- 如果你想可靠采 5kHz 内的信号，20kHz 是比较合理的
- 如果你想采 20kHz 信号本身，20kHz 采样率不够

所以 20kHz 的真正含义通常是：

- 目标信号有效带宽大概在 5~8kHz 以内
- 然后前端最好再加抗混叠低通

**2. PSC/ARR 怎么定**
你的工程里时钟树是：

- HCLK = 168MHz
- APB1 = 42MHz
- TIM3 clock = 84MHz

定时器公式是：

```
Fs = Ftim / ((PSC + 1) * (ARR + 1)) 
```

你代码里用了一个很常见的做法：

- 先把定时器计数频率降到 1MHz
- 再让它每 50 个计数出一次更新事件

所以：

```
PSC = 84MHz / 1MHz - 1 = 83 ARR = 1MHz / 20kHz - 1 = 49 
```

这就得到：

- 定时器每 1us 加 1
- 数到 50us 产生一次 Update
- TRGO 输出一次
- ADC 被硬件触发一次

也就是严格 20kHz

你可以把它记成一个设计习惯：

| 目标             | 选法                              |
| :--------------- | :-------------------------------- |
| 容易算、容易调试 | 先把计数器时钟化成 1MHz           |
| 更细频率分辨率   | 可以改成 10MHz 或直接用原始 84MHz |
| 要求精确整除     | 选 PSC/ARR 时尽量让结果无小数     |

举个对比例子：

- 1MHz 基准下，20kHz 很好配，因为 1000000 / 20000 = 50
- 如果你要 22kHz，1000000 / 22000 = 45.45，就不整了
- 这时可以换另一组 PSC/ARR，直接从 84MHz 里找更合适的整数分解

所以真正通用的方法是：

```
先定 Fs 再算 N = Ftim / Fs 最后把 N 分解成 (PSC+1)(ARR+1) 
```

**3. SamplingTime 怎么定**
这个参数最容易被误解。它不是“采样频率”，而是 ADC 在真正量化前，给内部采样电容充电的时间。

你这套 F4 可选值是：

- 3
- 15
- 28
- 56
- 84
- 112
- 144
- 480 cycles

你的当前工程默认轮询驱动在 [drv_adc.c](app://-/index.html?hostId=local) 里给 F4 选的是 112 cycles。这其实是一个偏稳妥的默认值。

选它的核心不是“越短越好”或“越长越好”，而是看这三个因素：

| 场景             | 推荐倾向 | 原因                     |
| :--------------- | :------- | :----------------------- |
| 低阻信号、要高速 | 短一些   | 充电快，吞吐高           |
| 高阻信号、要精度 | 长一些   | 让采样电容有足够时间建立 |
| 噪声大、输入不稳 | 长一些   | 对稳定建立更有帮助       |

你可以先记一个工程口诀：

低阻快采样，高阻长采样。

比如：

- 电位器输出、运放缓冲输出：可以试 15/28/56 cycles
- 分压电阻很大、NTC 网络、高阻传感器：优先试 84/112/144/480 cycles

为什么？
因为 ADC 采样瞬间不是“只看电压”，而是内部采样电容要从你的外部信号源那里“充电”。如果你的信号源太弱、高阻太大、采样时间太短，读数就会偏低、抖动、受前一通道影响。

**4. SamplingTime 和速度之间怎么权衡**
如果 ADC 时钟约为 21MHz，那一个 ADC 周期大约是：

```
1 / 21MHz ≈ 47.6ns 
```

那么单次转换总时间可以粗略理解为：

```
Tconv ≈ (SamplingTime + 12个左右的转换周期) / ADC时钟 
```

拿 84 cycles 粗估：

- (84 + 12) / 21MHz ≈ 4.6us

拿 112 cycles 粗估：

- (112 + 12) / 21MHz ≈ 5.9us

而你 20kHz 采样周期是 50us

这说明什么？

- 即便选 84 或 112 cycles
- 单通道 20kHz 仍然绰绰有余
- 所以在你这个速率级别，优先保证稳定性通常比极限压短采样时间更重要

换句话说：

20kHz 单通道在 F407 上，不是 ADC 跑不动，真正的难点通常在前端、电源、噪声和后处理。

**5. DMA 缓冲长度怎么定**
DMA 缓冲区不是越大越好，也不是越小越好。你真正要平衡的是：

- 处理延迟
- CPU 中断频率
- RAM 占用
- 算法每次需要多少点

你的代码用了：

```
#define ADC_BUF_LEN 1024 
```

如果采样率是 20kHz，那：

- 整个缓冲区 1024 点对应时间窗：

```
1024 / 20000 = 51.2ms 
```

- 半缓冲 512 点对应：

```
512 / 20000 = 25.6ms 
```

这意味着：

- DMA 每 25.6ms 触发一次半传输事件
- 每 25.6ms 触发一次全传输事件
- 线程每次处理 512 点

这是一个很稳、很容易处理的设置。

你可以按这个表来选：

| 缓冲长度 | 半缓冲点数 | 20kHz 下每半块时间 | 特点                        |
| :------- | :--------- | :----------------- | :-------------------------- |
| 128      | 64         | 3.2ms              | 实时性高，但中断/线程更频繁 |
| 256      | 128        | 6.4ms              | 比较均衡                    |
| 512      | 256        | 12.8ms             | 常见                        |
| 1024     | 512        | 25.6ms             | 更稳，适合块处理            |
| 2048     | 1024       | 51.2ms             | 延迟更大，但处理压力更低    |

怎么选最合理？

- 如果你做实时控制：偏小
- 如果你做统计、滤波、频谱：偏中等或偏大
- 如果你只是先验证通路：512 或 1024 很合适

**6. 为什么回调里不直接处理数据**
因为高频采样里，中断的职责应该尽量小：

- 只标记“前半块好了”
- 只标记“后半块好了”

不要在回调里：

- rt_kprintf
- 做复杂滤波
- 做浮点 FFT
- 发串口
- 存文件

原因很简单：
你在中断里干重活，就可能错过下一块数据处理窗口。

所以你现在这版结构：

- HAL_ADC_ConvHalfCpltCallback() 里发事件
- adc_worker() 线程里处理数据

## 四、工程工具与开发环境

> 概述：收纳和嵌入式开发强相关的工具链、虚拟机、编译流程与版本管理基础。

### 计算机

> 本章小结：本节属于“开发辅助知识”，不是狭义嵌入式核心内容。复习嵌入式主线时可跳读，需要搭环境或折腾工具时再回来看。

#### AI生成小项目

##### 提问技巧

1.明确需求文档，可以口述自己的需求然后让AI给你生成需求文档

`我现在需要生成一个用于社区下单配送酒类和小食品饮料的社区商店小程序，用户通过小程序可以直接下单，看到商品详情页，并且看到最近的活动，还有下单后可以看到预计送达时间和实时位置，生成相关的需求文档，使用的工具最好是与Node_js，python有关的，因为我是一个小白，目前电脑上已经安装好了这两个工具，如果有更好的方案建议也请提供 `

2.上传设计图，让其检查有误漏掉的功能，并补充到刚刚的文档中

3.AI编写要点

`假如说我要从0开始让AI帮我完成这样一个项目的编写，要注意的要点有什么呢？`

4.AI编写完整的提示词模板

`注意上面的要点，编写一份完整的AI生成该项目的提示词`

5.根据帮我生成一次完整对话的提示词

#### 虚拟机

##### WSL

步骤：

1	win+R进入管理员终端

```shell
# 1. 启用 WSL 功能
dism.exe /online /enable-feature /featurename:Microsoft-Windows-Subsystem-Linux /all /norestart

# 2. 启用虚拟机平台（WSL2 必需）
dism.exe /online /enable-feature /featurename:VirtualMachinePlatform /all /norestart

# 3. 重启电脑
shutdown /r /t 0
```

2	[安装WSL2内核更新包](https://aka.ms/wsl2kernel)，注意这一步需要打开梯子，并且他会自动安装ubuntu到C盘，如果是公司的电脑没有关系，因为公司电脑一般都是只有一个盘，如果是自己的电脑就需要下面的导出到其他盘并且重新注册用户的步骤

3	设置 WSL2 为默认版本

```shell
wsl --set-default-version 2
```

4	已安装的ubuntu转移到D盘

```shell
wsl --export Ubuntu "D:\WSL\Ubuntu-24.04.tar"
wsl --terminate Ubuntu
wsl --unregister Ubuntu
wsl --import Ubuntu "D:\WSL\Ubuntu-24.04" "D:\WSL\Ubuntu-24.04.tar" --version 2
notepad "D:\WSL\Ubuntu-24.04\etc\wsl.conf"

[user]
default=yourusername

wsl --set-default Ubuntu
#输入命令查看是否转移成功
wsl -l -v
#进入ubuntu
wsl -d Ubuntu
```

5	安装dockerdesktop，并且修改缓存文件位置![image-20260117145540590](/images/notes/image-20260117145540590.png)

6	拉取node_js

```shell
wsl -d ubuntu
docker pull node:24-alpine
docker run -it --rm --entrypoint sh node:24-alpine
```



docker run -it --rm -v "$(pwd):/app" -w /app -p 3000:3000 node:24-alpine sh -c "npm install && npm run dev"

docker run -it --rm -v "$(pwd):/app" -w /app --network=host node:24-alpine sh -c "npm install && npm run dev"

#### 编译流程

预处理-编译-汇编-链接

需要的工具，编译器，链接器，构建系统生成器，构建系统执行器，对应的脚本文件

##### Makefile

嵌套Makefile

```makefile
#当大型项目有很多模块和文件的时候，可以使用顶层Makefile管理
DIRS = LogMgr PowerMgr UpdateMgr Utils

.PHONY: all clean subdirs $(DIRS)
all: subdirs
subdirs: $(DIRS)
$(DIRS):
	make -C $@

clean:
	for dir in $(DIRS); do \
		make -C $$dir clean; \
	done

# 可选：并行构建
# make -j8 subdirs
```

##### 伪目标

```makefile
#在makefile中，不论什么时候建立新的目标都要使用伪目标
.PHONY:clean
clean:
	rm *.o tmp
```

### GIT

> 本章小结：带 `submodule` 的仓库里，最关键的心智模型是“父仓库记录子模块 commit，而不是分支”。执行 `pull` 后若结果不对，优先补 `git submodule update --init --recursive`。

#### 一套够用的 Git 流程（适用于带 submodule 的项目）

先理解 `submodule` 的本质：

- 父仓库记录的是“子模块的某个 commit”，不是“子模块的某个分支”。
- `git pull` 只会更新父仓库本身，**不会自动把每个子模块切到父仓库记录的提交**。
- 所以带 submodule 的项目里，很多“命令执行了但结果不对”，本质上是少做了一步 `git submodule update --init --recursive`。

##### 1. 首次克隆

```shell
git clone --recurse-submodules <repo-url>
cd <repo>
git submodule sync --recursive
git submodule update --init --recursive
```

如果仓库或子模块用了 Git LFS，再补：

```shell
git lfs install
git lfs pull
git submodule foreach --recursive git lfs pull
```

##### 2. 如果已经 clone 了，但忘记带 submodule

```shell
cd <repo>
git submodule sync --recursive
git submodule update --init --recursive
```

##### 3. 每天开始工作前

```shell
git status
git fetch --all --prune
git pull --ff-only
git submodule update --init --recursive
```

适用场景：你只想把本地仓库同步到远端最新状态，并确保所有子模块回到父仓库记录的提交。

##### 4. 创建自己的功能分支

```shell
git switch -c <feature-branch>
git push -u origin HEAD
```

如果你的 Git 版本较旧，也可以用：

```shell
git checkout -b <feature-branch>
git push -u origin HEAD
```

##### 5. 只修改主仓库文件时的最小流程

```shell
git status
git add <files>
git commit -m "message"
git push
```

##### 6. 同时修改了某个子模块时

先在子模块内提交：

```shell
cd path/to/submodule
git status
git switch -c <submodule-branch>
git add <files>
git commit -m "message"
git push -u origin HEAD
```

然后回到父仓库，提交“子模块指针变更”：

```shell
cd <repo-root>
git add path/to/submodule
git commit -m "Update submodule pointer"
git push
```

##### 7. 拉到别人修改后的正确状态

```shell
git pull --rebase
git submodule update --init --recursive
```

如果看到子模块目录“看起来没更新”，优先先做上面这两步，而不是直接怀疑仓库坏了。

##### 8. 想把子模块强制恢复到父仓库记录的提交

```shell
git submodule update --init --recursive --force
```

这个命令的含义是：以父仓库记录为准，把每个子模块 checkout 到对应提交。

##### 9. 确认当前 submodule 状态

```shell
git submodule status --recursive
git status
```

常见含义：

- 前面带 `-`：子模块还没初始化
- 前面带 `+`：子模块当前提交和父仓库记录的不一致
- 前面带 `U`：子模块冲突

##### 10. 想放弃本地改动并恢复干净工作区

只在**确认不要本地修改**时使用：

```shell
git reset --hard HEAD
git clean -fd
git submodule foreach --recursive "git reset --hard HEAD"
git submodule foreach --recursive "git clean -fd"
git submodule update --init --recursive --force
```

如果构建产物很多，确实需要连 `.gitignore` 文件也清掉，再额外使用：

```shell
git clean -xfd
git submodule foreach --recursive "git clean -xfd"
```

##### 11. 最常见的错误认识

- 误区：`git pull` 之后子模块一定也同步好了。
  事实：通常还要补 `git submodule update --init --recursive`。
- 误区：父仓库切了分支，子模块也会自动切到同名分支。
  事实：子模块默认只会切到父仓库记录的 commit。
- 误区：在父仓库提交后，子模块修改也已经保存。
  事实：父仓库只能记录“子模块指针变化”，子模块自己的改动仍要到子模块里单独提交。

##### 12. 最小可执行命令集

如果你只想记住最少的命令，记这 6 组就够了：

```shell
# 首次克隆
git clone --recurse-submodules <repo-url>

# 拉最新并同步子模块
git pull --ff-only
git submodule update --init --recursive

# 新建开发分支
git switch -c <branch>

# 提交主仓库改动
git add <files>
git commit -m "message"
git push -u origin HEAD

# 子模块回到父仓库记录状态
git submodule update --init --recursive --force

# 放弃本地修改（谨慎）
git reset --hard HEAD
git clean -fd
```

参考：

- [Git教程](https://liaoxuefeng.com/books/git/time-travel/reset/index.html)

## 五、补充能力：算法与阅读摘记

> 概述：算法用于补强底层思维和面试/实现能力；阅读摘记保留书中值得沉淀的方法与案例。

### 算法

> 本章小结：本节是补充能力区，目标不是刷题数量，而是训练数据结构、位运算和复杂度意识。和嵌入式直接相关的部分，优先看位操作与基础数据结构。

#### 数据结构

##### 堆/二叉树

**父节点 i**

索引=(j-1)/2

**子节点 j**

左子节点索引=2*i+1

右子节点索引=2*i+2

**叶子节点**

概念：没有孩子的节点

通用公式：n个元素 → 最后一个非叶子节点索引为 `(n/2) − 1`

**完全二叉树**

- 除最后一层外，**其他各层的节点数都达到最大值**（即每层满）；
- **最后一层的节点都连续集中在最左边**，不能有“中间空缺”。



##### 哈希表

**哈希表是一种通过键（Key）来直接访问值（Value）的数据结构**，将值通过哈希公式转换为索引，直接访问。

###### 核心组件

一个哈希表主要由以下三个核心部分组成：

1. **键（Key）**： 你要存储和查找数据时使用的标识符。比如，在电话簿中，人名就是键。
2. **值（Value）**： 与键相关联的实际数据。在电话簿中，电话号码就是值。
3. **哈希函数（Hash Function）**： 将键映射到数组索引的数学函数。它是哈希表的心脏。

###### 常见哈希函数

| 类型           | 示例                                          | 适用场景     |
| :------------- | :-------------------------------------------- | :----------- |
| **除法取余法** | `hash = key % table_size`                     | 整数键       |
| **乘法取整法** | `hash = floor(key * A % 1 * table_size)`      | 浮点数键     |
| **数字分析法** | 分析数字的分布规律                            | 特定模式数据 |
| **平方取中法** | `hash = (key * key) // 10^(n/2) % table_size` | 数字键       |
| **字符串哈希** | 逐字符处理                                    | 字符串键     |

由于哈希函数设计可能不合理，可能出现多个不同值对应同一个索引

###### 冲突解决方法

###### 链地址法（Separate Chaining）

| 特性         | 描述                   | 时间复杂度        |
| :----------- | :--------------------- | :---------------- |
| **原理**     | 每个哈希桶维护一个链表 |                   |
| **插入**     | 在对应链表头部添加     | O(1)              |
| **查找**     | 在对应链表中搜索       | O(k)，k为链表长度 |
| **删除**     | 在对应链表中删除       | O(k)              |
| **空间开销** | 需要额外指针存储       | 较大              |

###### 开放定址法（Open Addressing）

| 类型         | 探测序列                               | 优点       | 缺点                 |
| :----------- | :------------------------------------- | :--------- | :------------------- |
| **线性探测** | `h, h+1, h+2, ...`                     | 简单易实现 | 容易聚集             |
| **二次探测** | `h, h+1², h+2², ...`                   | 减少聚集   | 可能无法探测所有位置 |
| **双重哈希** | `h, h+hash2(key), h+2*hash2(key), ...` | 分布均匀   | 计算复杂             |

###### 创建哈希表

初始化（构造函数）

方法：查找，插入，删除，重置





#### 排序算法

##### 快速排序

核心思想：一直覆盖已经保存过的值，同时不重复比较。使用递归不断分组，直到两边都只剩小于等于1个数字。

步骤

1. 理解分割函数
2. 递归分割，即在第一个分割出的两个数组上继续分割，直到两边数组都只剩小于等于1个数字

##### 堆排序

核心思想：使用最大堆，挑选出堆中最大的数到堆顶，交换数字后，继续调整重复交换

步骤

1. 构建第一个最大堆
2. 交换堆顶（最大的数字）和末尾数字，堆大小减一，重新调整最大堆



#### 位操作

##### 简单

###### 二进制原理

目标：将指针指向的字符转换为二进制，然后进行加减

输入：两个char  *

输出：一个char  *

分解目标：1.将指向的字符读取并转换为二进制	2.二进制加减	3.将结果重新转换成指向char的指针

分析情况：1.两个字符一长一短；两个字符长度相等	2.都不进位；第一项进位后项不进位；第一项不进位后项进位；都进位

选择指标进行分类：1.选择最长的那个字符串	2.从右往左依次相加，同时根据位数有没有耗尽来判断

###### 寻找只出现一次的数

目标：给你一个 **非空** 整数数组 `nums` ，除了某个元素只出现一次以外，其余每个元素均出现两次。找出那个只出现了一次的元素。设计并实现线性时间复杂度的算法来解决此问题，且该算法只使用常量额外空间。

输入：vector<int>& num

输出：int 次数

分解目标：1.循环元素并统计次数 2.删除元素

分析情况：因为要让时间复杂度为O(n)，空间复杂度为O(1)，所以需要使用异或运算。

解决方法：a^=num;

###### 颠倒二进制位

目标：颠倒给定的 32 位有符号整数的二进制位。

输入：十进制数

输出：颠倒后的十进制数

分解目标：1.将数字转换为二进制数 2.按位取出并且颠倒下标赋值

分析情况：1.给到的十进制数可能会超出范围，所以应该是不能使用原有的函数，而要自己设计转换二进制的方法（除二取余）

解决方法：循环中同时进行取位和累加

###### 位1的个数

目标：获取二进制中1的个数

输入：十进制数

输出：十进制数

分解目标：1.转化为二进制 2.累加1的位数

分析情况：1.只有一个输入不需要考虑长度之间的关系

解决方法：循环中使用& 1，得到最终为1的个数

###### 完全二叉树的节点个数

目标：获取完全二叉树的节点个数

输入：完全二叉树

输出：int

分解目标：1.计算深度	2.找到最后一层，并使用二分查找	3.查找同时检查是否存在该节点

分析情况：

对于最大层数为 *h* 的完全二叉树，节点个数一定在 [2^h^ ,2^h+1^−1] 的范围内，可以在该范围内通过二分查找的方式得到完全二叉树的节点个数。

如何判断第 k 个节点是否存在呢？如果第 k 个节点位于第 h 层，则 k 的二进制表示包含 h+1 位，其中最高位是 1，其余各位从高到低表示从根节点到第 k 个节点的路径，0 表示移动到左子节点，1 表示移动到右子节点。通过位运算得到第 k 个节点对应的路径，判断该路径对应的节点是否存在，即可判断第 k 个节点是否存在。

查找存在则说明节点数更大，查找不存在则说明节点数更小。

解决方法：

###### 2的幂次数

目标：查探输入是否为2的幂次数

输入：int n

输出：bool

分析情况：2的幂次数在二进制中只有一个1，所以只要有一种方法可以直接确定是否为1个1

分解目标：确定n是否只有一个1

解决方法：n & (n-1) =0 则说明只有一个1

###### 比特位计数

目标：计算0-n中每一个数的二进制中1的个数

输入：int n

输出：vector<int> 里面是每一个n对应的1的个数

分析情况：与单个数计数一样

分解目标：1.转为二进制 2.与1进行与运算，获得结果 3.累加1的个数 4.转到下一个数

###### 4的幂次

目标：计算数是否是4的幂次

输入：int n

输出：bool

分析情况：是4的幂次就一定是2的幂次，那么2的幂次可以用x&=(x-1) == 0，4的幂次的区别在于有奇数位为1。

分解目标：直接return，n>0 && n&=(n-1)  == 0&& n& (0xaaaaaaaa) == 0

###### 3的幂次

目标：计算数是否是3的幂次

输入：int n

输出：bool

分析情况：与4的幂次不同的是3是最小的数，类似于2,同时3的幂次位也没有一定规律，所以可以用范围内的最大的3的幂次对给定的数取余

分解目标：直接return，n>0 && 1162261467 % n == 0; 位数32位

###### 找不同

目标：找到两个长度相差1的字符串中不同的那一位

输入：string string

输出：char

分析情况：两个字符串相差1并且其他位都相同，这表示可以通过异或运算找到不同的那一位

分解目标：1.分别取出每一位，进行异或运算 2.返回剩余的一个char的ASCII码

###### 汉明距离

目标：找到两个长度相同的二进制数中不同的位数

输入：int ,int

输出：int

分析情况：两个数转化成二进制后都会变成只有0,1。所以直接对两数进行异或运算，就能得到不同的位数，并且该位的值为1，再使用__builtin_popcount就可以直接得到1的个数，这个函数是GCC/CLANG编译器中自带的函数。

分解目标：1.进行异或运算并直接传入__builtin_popcount

###### 数字的补数

目标：对一个整数进行取反，然后转化为十进制输出

输入：int 

输出：int

分析情况：由于计算机中直接取反是32位的，如果输入是4，使用~4前面的补位都是0，那么就会造成取反后前面的位数都是1，答案就不对了。所以换一个思路使用mask，这个mask能够包含住整数，也就是范围大于整数。那么问题就来到了如何求得这个mask，有一个固定的套路函数while(mask < num){mask = (maks << 1)|1;}

分解目标：1.先求得最大的mask，2.返回mask和num得异或值

###### 错误的集合

目标：对数组中的1~n的整数进行检测，是否缺少了一个数字，并找出重复数字

输入：vector<int>&

输出：vector<int>

分析情况：最简单的方法就是对数组先进行一次查重操作，然后进行一次或非操作。

分解目标：1.先求得最大的mask，2.返回mask和num得异或值

##### 中等

###### 交替开关

目标：有n盏灯，初始状态为1，有4个开关，在presses次按压中，每一次都要按下一个开关，四个开关的功能是

- **开关 1 ：**反转当前所有灯的状态（即开变为关，关变为开）
- **开关 2 ：**反转编号为偶数的灯的状态（即 `0, 2, 4, ...`）
- **开关 3 ：**反转编号为奇数的灯的状态（即 `1, 3, ...`）
- **开关 4 ：**反转编号为 `j = 3k + 1` 的灯的状态，其中 `k = 0, 1, 2, ...`（即 `1, 4, 7, 10, ...`）

目标是求得可能得状态数

输入：int n, int presses

输出：int

分析情况：枚举之后发现，其实每6盏灯之间是一个循环，这就可以让观察的灯数量缩减到只需要考虑前6盏灯。其次，考虑6盏灯中每一盏灯会受到的开关的影响

6k+1会受到1、3、4开关的影响
6k+2会受到1、2开关的影响
6k+3会受到1、3开关的影响
6k+4会受到1、2、4开关的影响
6k+5会受到1、3开关的影响
6k+6会受到1、2开关的影响

可以认为6k+2和6k+6可以合并，6k+3和6k+5可以合并，因为状态相同

进一步，我们设按下4种开关的次数分别为a、b、c、d，由于偶数次按压相当于没按，所以有
①6k+1的状态为(a + c + d) % 2
②6k+2的状态为(a + b) % 2
③6k+3的状态为(a + c) % 2
④6k+4的状态为(a + b + d) % 2

由于①和③都受到1、3开关的影响，所以若①③状态相同，则d必然为偶数；若①③状态不同，则d必然为奇数

由于②和④都受到1、2开关的影响，并且④和d有关系，所以若d为偶数，则②④状态相同；若d为奇数，则②④状态不同

分解目标：分析法：直接分析出最后我们只需要研究三盏灯的变化数量，然后直接给出答案；枚举法：

### 嵌入式软件开发精解

> 本章小结：这一章偏书摘和方法论沉淀，不少概念会和前面的 C/C++、内存、调试章节重叠。复习时优先关注“新增的工程视角”，对重复语法点不必重复背诵。

#### 3 编程

##### 3.1 为特殊存储器编程

###### 3.1.2 非易失性存储器

通常来讲，可以通过提供一个备份电源来驱动易失性的RAM来达到非易失性的效果

要把非易失性RAM看做易失性的需要留意两个方面的问题：**第一个问题是**，启动系统时，一般会先进行RAM的初始化和自检。如果将非易失性的RAM看做易失性的RAM显然不能够进行初始化，但是自检还是有必要的。自检会破坏一部分RAM的内容，如果在启动的时候测试，而测试又被破坏那么这部分数据就失去了。**为了解决这个问题**，可以利用内存芯片的特性：RAM芯片输出数据都是每一位有单独的信号线而一块RAM可能是负责其中8位的数据，所以一般内存芯片出错时，不会影响整块字节，更多一系列字节的某一位都出现问题。**第二个问题是**，非易失性RAM不需要在每一次启动的时候都初始化，但是如何判断此时是否是第一次初始化芯片呢，因为第一次上电不论是易失性还是非易失性都需要初始化。**有两种解决方法**，第一个使用一个非随机的标记字节来表示非易失性RAM已经设置完毕，第二个使用校验和来确保数据的完整性。

以下是一个测试代码样例

```c
#define SIG 0
#define CHK 4
#define NVR_SIZE 256

extern unsigned char nvram[NVR_SIZE];

int nvr_check()
{
    int i;
    unsigned char sum = 0;
    /* 检查标记字节 */
    if(nvram[SIG] != 0 || nvram[SIG＋１] != 0xff ||nvram[SIG＋２]　!= 0x55 || nvram[SIG+3] != 0xaa)return (-1);
    /* 检查校验和 */
    for(i = CHK; i < NVR_SIZE; i++)sum += nvram[i];
    if(sum != 0)
    {
        nvr_init();
        return (-1);
    }
    else
    {
        return 0;
	}
}
```

###### 3.1.3 共享存储器

涉及到存储器需要考虑的因素：1.多个微处理器可能会同时读取和写入，所以要用到mutex或者其他方法防止；2.两个处理器同时参与时数据的字节序、浮点数格式可能不同；3.对不同的处理而言，处理器的地址可能不同

解决方案：1.通过定义一个消息传递模式来解决，有一些双口RAM的设备使用系统中断来实现握手机制；2.在不能处理既定数据类型的处理器上进行格式转换：检测字节序，再做浮点数数据转换；3.在嵌入式系统中一般使用MMU管理系统（物理-》逻辑）+链接文件（告诉MCU逻辑地址对应的作用）+代码层（使用逻辑地址）

##### 3.2 嵌入式系统中的自检

###### 3.2.1 存储器测试

RAM测试时可能会被多线程重入，会导致读取到已经改变的区域的数据，所以测试时要禁用中断。

RAM**启动时测试代码**

```c
/**
 *@function 检查RAM是否正常
 *1.将所有位置零
 *2.设置某一位为1，检查其他位是否还全部为0
 *3.将置为1的位清零，检查所有位是否全为0
 *4.对所有位重复这个检查
 */
#define RAM_SIZE 1000
extern char RAM[RAM_SIZE];
register int bit, ramloc, count;
register char mask;
for(count = 0; count < RAM_SIZE; count++)
{
    RAM[count] = 0;
}
for(ramloc = 0;ramloc < RAM_SIZE;ramloc++)
{
    mask = 1;
    for(bit = 0; bit < 8; bit++)
    {
        RAM[ramloc] = mask;
        if(RAM[ramloc] != mask) fail();
        if(count = 0; count < ramloc; count++) if(RAM[count]!=0) fail();
        if(count = ramloc+1; count < RAM_SIZE; count++) if(RAM[count]!=0) fail();
        RAM[ramloc] = 0;
        if(count = 0; count < RAM_SIZE; count++) if(RAM[count]!=0) fail();
        mask <<= 1；
    }
}
```

RAM**空闲时测试代码**

```c
#define RAM_SIZE 0x1000
extern char RAM[RAM_SIZE];
const char tests[] = {0, 0xff, 0x55, 0xaa};

int ramtest()
{
    int testnum, ramloc;
    char save;
    for(ramloc = 0; ramloc < RAM_SIZE; ramloc++)
    {
        save = RAM[ramloc];
        for(testnum = 0;testnum < sizeof(tests); testnum++)
        {
            RAM[ramloc] = test[testnum];
            if(RAM[ramloc] != tests[testnum])
            {
                return (1);
            }
            RAM[ramloc] = save;
        }
	}
    return (0);
}
```

###### 3.2.2 IO设备的自检

通常会设计一个回送机制，回送机制将输出数据读回进行验证，或者将数据发送到输入端

###### 3.2.3 RAM测试中的多线程

**堆栈限制**

使用RTOS的时候每一个任务都需要创建一个堆栈，一般计算堆栈大小的方法是先估计，出现问题后再进行修改。

一个简单的预防堆栈溢出的自检技术是在每项任务的堆栈顶设置边界标记字，将这些字设置为特定的值，系统每隔一定周期就会检查他们的值，一般设置为0，如果不为0就说明程序的堆栈越过了栈顶。

###### 3.2.4 看门狗

我已经学习过的是硬件看门狗，但是硬件看门狗是定期产生中断来检测CPU等硬件，并不能发现软件的问题。

主动式看门狗：需要程序定期访问特定的地址，从而达到喂狗的目的

##### 3.3 命令行解释器

调试：验证程序是否按照设计的要求执行任务–开发阶段

诊断：诊断功能来确定软硬件是否在正常工作–客户使用阶段

###### 3.3.4 设计命令行解释器

**实现CLI的逻辑**

CLI有三个步骤：

1. 识别命令
2. 收集并处理参数
3. 执行命令

实现的思路：

1. 需要一个有效命令的列表，在其上进行字符串比较
2. ？
3. 构建一个所有函数的地址列表，按照和命令列表相同的顺序排列

可能的问题：

- 如果有参数，我们需要多少？
- 每个参数的数据类型是什么？
- 有没有非必需的参数？
- 操作者在输入的时候有多大的灵活性？
- 参数如何传递给相应的函数？

###### 3.3.5 命令行解释器的实现

CLI要具有以下功能：

- 在可以接受命令的时候输出一个提示符$。
- 回车键被按下前不理会操作者输入的内容。
- 空命令将被忽略，系统输出提示符，并等待下一个命令。
- 一个命令由一系列令牌组成，符号间用空格隔开。
- 读取命令的时候从左至右分析每个令牌。
- 每个令牌会被检查其合法性。每个令牌前3个字母和令牌的长度是十分重要的。对大小写不敏感，而且所有不是空格的ASCII字符都是有效的。
- 如果命令是非法的，我们会尝试将其作为一个数字处理。

```c
struct dtable
{
    union
    {
        struct
        {
            unsigned char len;
            char word[3];
        } bytes;
        unsigned long bits;
    } id;
    void (*func)();
};
#define ENTRIES 10
void dot(void);
void store(void);
void at(void);
void query(void);
void plus(void);
void dump(void);
void quit(void);
void v1(void);
void v2(void);
void v3(void);
struct dtable dictionary[ENTRIES] = 
{
    {1, '.', 0, 0, dot},
    {1, '!', 0, 0, store},
    {1, '@', 0, 0, at},
    {1, '?', 0, 0, query},
    {1, '+', 0, 0, plus},
    {4, 'd', 'u', 'm', dump},
    {4, 'q', 'u', 'i', quit},
    {2, 'v', '1', 0, v1},
    {2, 'v', '2', 0, v2},
    {2, 'v', '3', 0, v3},
};
```

##### 3.4 交通信号灯的设计

###### 应用程序

- 行人按下按钮
- 交通信号灯由黄色变成红色，行人信号从stop变成go
- 一段时间后，黄灯和go开始闪烁
- 再过一小段时间，信号灯变成黄灯，行人信号恢复为stop
- 在接下来的一段时间内，按钮将不起作用

#### 4 C语言

##### 4.8 精通结构布局

要计算结构占到内存空间的大小，首先需要了解两个概念：数据总线宽度，自然边界

**数据总线宽度**

概念：一个处理器访问周期最多可以访问的数据位数

分类：BUS16(2字节),BUS32(4字节),BUS64(8字节)

**自然边界(N)**

N = min(总线宽度，数据类型大小)

如果遇到结构体嵌套结构体，那么以被嵌套的结构体中的最大的数据类型作为数据类型大小

**黄金法则**

1. 非压缩的结构体的自然边界和具有最大需要的数据成员一致，为了准确对齐，在成员之间可能需要填充字节
2. 非压缩的结构体的总大小是其自然边界的倍数，因此在结构体末尾可能需要填充字节
3. 一个确定的结构体大小总是固定的，就算是外面用了packed，但是也不会影响到内部的结构体的大小

##### 4.9 存储器

一个段是一个可以被任意命名的逻辑存储区域，在链接时被分配待定的地址。一个典型的编译器会根据信息类型的不同产生至多7个段。

链接器的职责是将所有段的内容组合在一起，并在存储器中正确定位他们

调试器也可以准确定位

##### 4.10 指针和数组

为什么给指针+1后机器代码是+4？因为这个指针指向了某一种数据类型，这种数据类型的大小是4字节。(指向的对象是struct和typedef的时候也是如此)

void类型的指针被称为通用指针，只有被强制转换为其他正常的类型之后才能进行运算

数据是一块有数据类型的内存空间，数组名是一个指针，不过这个指针是一个常量，不能进行修改，比如自增自减

##### 4.11 存储空间

**静态存储**：在函数内部定义的变量如果声明为static，那么就会被存储在静态存储区中。静态存储区一般在RAM的顶部

**自动变量**：函数中没有被定义为static的变量就会作为自动变量。链接器会在动态存储区的尾部建立堆栈，一般是从下往上，动态存储剩余的部分通常会作为堆区。

#### 5 C++

为什么现在嵌入式中使用C++？

具有对C语言的向下兼容性，还具备非常方便的新特性

##### 5.2 为什么要从C转向C++

**隐藏具体实现的细节**

在公司项目中会见到一个个编译好的库，这些库，我们可以直接调用函数，但是看不到函数中的具体实现

**重载操作符**

可以重载一些操作符达到实现特殊功能的目的

**重载函数名**

C++允许对一个函数名进行多重定义，要求是重载的函数之间的函数参数数目，类型不能完全相同。

**从基类中衍生新的类**

```c++
class filename : public string
{
    public:
    	friend filename & operator+(filename &, filename &);
    	FILE* open();
};
```

上述代码实现了从string中继承基础功能，并且重载+，然后取消原本string中+的应用，添加新接口open。

**增加函数参数而不改变调用语句**

```c++
extern void f2(int j, int i = 0);
f2(3);
```

**使用更加简单的IO库**

使用stream.h库，不用考虑到类型对应问题

##### 5.3 扫清通向C++的障碍

**步骤**

1. 实现可重用性
2. 编写CleanC
3. 引入C++

**实现可重用性**

在C++中调用C的函数，需要先使用extern “C”{}

**编写CleanC**

类型检查：函数必须先声明或者定义才能够被调用

数据类型转换：显式进行数据转换，防止隐含转换出错

枚举类型不能用数字替换：enum greek{ALPHA}; func(ALPHA);

字符串：要为\0预留空间

结构和枚举的作用范围：C语言中嵌套的第二个struct也可以单独创建对象，但是在C++中不允许所以

```c++
struct in
{
    int i;
};
struct out
{
    struct in m;
    int j;
};
struct in inner;
struct out outer;
```

多重声明：C++中只能包含一个实际有效的声明

更多的关键字：变量和类还有函数一律首字母大写就可以避免这个问题

**编写C+：接近C++**

函数参数使用引用替代指针：在C中我们只能使用指针，但是C++中可以使用引用，会让代码更加清晰，并且不需要复制指针

变量定义的位置：在C+中，变量可以到要使用的时候再定义

构造函数的出现：结构体的初始化可以是隐式的

```c++
struct list
{
    int data;
    list *ptr;
    list(int d = 0, list *p = NULL)
    {
        data = d;
        ptr = p;
	};
};
list links;
```

动态内存：C++中使用析构函数解决这个问题

##### 5.4 嵌入式中模板的使用

使用模板可以减少程序员书写相同代码，不同数据类型函数的时间。但是使用模板之后因为每一次调用都相当于一次实例化静态函数的过程，所以会造成在每一个模块中有重复函数的出现。唯一的解决方法是限制使用模板或者使用能够自动整合重复函数的编译器。

##### 5.5 C++的异常处理

**C异常处理**

惯例是建立一个全局变量errno，检测到错误时将其设置为特定的非零值。

有以下几个问题：很笨，因为每次调用库函数都检查errno是不切实际的；并不能每次都检查，在程序主动调用一次库函数时，程序员可能并没有想到会调用；无重入性，在执行A操作失败并置位后，检查位之前，有中断或者任务切换，执行任务B成功并再次置零，就会导致程序检测不到A的失败。

**C++异常处理**

异常处理模型：

- 库函数检测到错误后抛出一个异常
- 异常处理程序能够捕获异常
- 程序通过使用try代码块来激活异常处理机制

```c++
char store[100];
void scopy(char* str)
{
    if(sizeof(store)+1 < strlen(str)) throw -1;
    strcpy(store, str);
}
void get_string()
{
    char buff[100];
    cin >> buff;
    scopy(buff);
}
main()
{
    try
	{
    	get_string();
	}
	catch(int err)
	{
    	std::cout<< "String too long"<< std::endl;
	}
}

```

特殊情况

如果抛出异常的时候没有对应的catch块，此时terminate()库函数会被调用。如果是库中的terminate()函数只有结束程序运行的功能，必须编写自己的terminate()函数，并在链接的时候提供函数定义。

或者另一种方式是

```c++
catch(...)
{
    //该catch会捕获一切没有被捕获的异常
}
```

##### inline

作用：内联函数作为 C++ 中的特性被用来降低函数调用开销，但要判断内联后的函数体大小是否值得展开；如果展开后的代码比一次正常调用更大，收益就未必成立

###### 内联函数无法内联的情况

###### 一、函数自身特性导致无法内联

这类场景下，函数本身的结构或特性与内联的设计初衷冲突，编译器直接拒绝内联：

1. **函数包含递归调用**：递归是自身调用自身的逻辑，编译器无法提前确定递归深度，无法将无限嵌套的调用展开为直接代码，因此递归内联函数必然不会被内联；
2. **函数包含复杂控制流**：若函数内有**循环（for/while/do-while）、switch 多分支语句、goto 跳转语句**等，编译器会判定其 “代码体复杂”—— 内联后会导致调用处代码量大幅膨胀，违背内联 “减少调用开销、提升执行效率” 的初衷，因此会放弃内联；
3. **函数存在非局部跳转**：包含`setjmp()`/`longjmp()`（C 语言）或异常抛出 / 捕获（C++）的函数，执行流程存在不可预测的跳转，编译器无法安全地将其代码内联到调用处，避免执行逻辑混乱；
4. **函数定义不满足 “单一定义规则（ODR）”**：内联函数要求**定义必须出现在所有调用它的编译单元中**（通常需将定义写在头文件），若仅在某一`.cpp`文件中定义、其他文件仅声明后调用，编译器在处理跨文件调用时无法获取函数体代码，自然无法内联。

###### 二、函数调用方式导致无法内联

函数本身符合内联条件，但调用时的形式让编译器无法完成展开：

1. **通过函数指针调用**：当内联函数的地址被赋值给函数指针，后续通过该指针调用函数时，编译器无法提前确定指向的具体函数（即使逻辑上唯一），只能通过**间接调用（地址跳转）** 执行，无法内联；
2. **跨编译单元的调用**：内联函数的定义若仅存在于 A 编译单元（如 A.cpp），B 编译单元（B.cpp）仅通过头文件声明调用该函数时，B 的编译器在编译阶段无法看到函数体代码，只能生成普通的跨文件函数调用，无法内联（解决方法：将内联函数定义写入头文件，让所有调用单元可见）。

##### 虚函数

仅存在于**类的继承体系中**，是**派生类对基类虚函数的重新实现**：基类用`virtual`声明虚函数，派生类定义**函数签名完全一致**的函数（C++11 加`override`校验），目的是让**基类指针 / 引用**指向派生类对象时，能调用派生类的实现（运行时多态）。

**虚基类函数调用的要求**

重写的严格要求（三同原则）：

- 函数名**完全相同**；
- 参数列表**完全相同**（参数类型、个数、顺序一致，值传递 / 引用传递也要一致）；
- 返回值**一致**（特殊情况：协变返回值，如基类返回`Base*`，派生类返回`Derived*`，属于合法重写）。

```c++
#include <iostream>
using namespace std;

// 基类：声明虚函数
class Animal {
public:
    virtual void makeSound() {
        cout << "动物发出通用叫声" << endl;
    }
};

// 派生类1：重写虚函数（加override）
class Cat : public Animal {
public:
    void makeSound() override {
        cout << "喵喵喵" << endl;
    }
};

// 派生类2：重写虚函数
class Dog : public Animal {
public:
    void makeSound() override {
        cout << "汪汪汪" << endl;
    }
};

// 测试函数：接收基类引用，实现多态调用
void callSound(Animal &animal) {
    animal.makeSound(); // 调用哪个版本，由运行时的实际对象类型决定
}

int main() {
    Animal animal;
    Cat cat;
    Dog dog;

    callSound(animal); // 基类对象 → 调用基类：动物发出通用叫声
    callSound(cat);    // 派生类Cat对象 → 调用Cat重写版：喵喵喵
    callSound(dog);    // 派生类Dog对象 → 调用Dog重写版：汪汪汪

    // 基类指针方式（同样触发多态）
    Animal *p1 = &animal;
    Animal *p2 = &cat;
    Animal *p3 = &dog;
    p1->makeSound(); // 动物发出通用叫声
    p2->makeSound(); // 喵喵喵
    p3->makeSound(); // 汪汪汪

    return 0;
}
```

**纯虚函数 / 抽象类的核心特点**：

1. 抽象类**无法实例化对象**（`Animal a;` 编译报错）；
2. 派生类**必须重写基类的所有纯虚函数**，否则派生类也会成为抽象类（无法实例化）；
3. 常用于定义**接口规范**（比如所有动物都必须有 “叫声”，但基类无法确定具体叫声，强制派生类实现）。

```c++
class Animal {
public:
    // 纯虚函数：基类无实现，强制派生类必须重写
    virtual void makeSound() = 0;
};
```

##### 函数重载

可存在于**普通全局函数**或**同一个类的成员函数中**（**跨类 / 继承体系中无重载**），是**同一作用域内**定义**函数名相同、参数列表不同**的多个函数，目的是让同一函数名适配不同的参数类型 / 个数，**调用行为在编译时就已确定**（静态联编）。

##### 5.7 C++中只写端口

###### 子类继承基类构造函数

有两种方法，第一种需要每一个构造函数都重新写，如果不重新写就无法使用vwop对象去运行wop中的构造函数；第二个方法直接在vwop中继承所有的基类构造函数，同时针对需要新增变量的基类构造函数，重新写一遍子类构造函数，对于多个基类构造函数对应的原则是数据类型，数量和顺序

```c++
typedef int init;
class wop { // 所有基类逻辑、成员仅在wop内部定义，子类无重复
public:
    wop() { /* 无参构造：默认硬件初始化 */ }
    wop(long port, init init = 0) { /* 核心构造：端口+初始化标识配置 */ }
    wop(int baud) { /* 额外构造：波特率配置（如UART/串口） */ }
    // 基类自有成员（子类通过继承使用，无重复定义）
    long base_port;
    init base_init;
};
//方法一
class vwop : public wop {
public:
    VW_MEMBERS; // 子类专属成员

    // 手动定义1：匹配基类原有核心构造（long+init）
    vwop(long port, init init = 0)
        : wop(port, init), vw_port_state(0), vw_irq_enable(false) {
        cout << "[vwop] 自定义构造1执行（无irq_prio）" << endl;
    }
    // 手动定义2：自定义扩展构造（long+init+irq_prio）
    vwop(long port, init init, int irq_prio)
        : wop(port, init), vw_port_state(0), vw_irq_enable(true), vw_irq_prio(irq_prio) {
        cout << "[vwop] 自定义构造2执行：irq_prio=" << irq_prio << endl;
    }
};

//方法二
class vwop : public wop {
public:
    // 子类专属成员：类内初始值（与写法1完全一致，无差异）
    int vw_port_state = 0;
    bool vw_irq_enable = false;
    int vw_irq_prio;

    // 核心行：C++11构造函数继承语法
    // 差异点1：一行代码让编译器「自动继承基类所有3个构造函数」
    using wop::wop; 

    // 自定义扩展构造：仅补充基类「无此签名」的构造，无需复刻基类已有构造
    // 差异点2：仅定义扩展逻辑，无需手动复刻基类任何构造的参数/默认值
    vwop(long port, init init, int irq_prio)
        : wop(port, init), // 显式调用基类long+init构造（与写法1一致）
          vw_port_state(0),
          vw_irq_enable(true),
          vw_irq_prio(irq_prio) {}
};
```

编译器的匹配逻辑是 **“精准匹配优先，无歧义则执行，有歧义则编译报错”**，匹配的核心依据是**传参的「类型、数量、顺序」**，与基类构造函数的参数签名完全对应。下面结合你给出的 5 个调用示例，逐一对标基类构造（基类含 4 个构造：无参、`int baud`、`long+init`、`long+init+char`），拆解**每一个对象调用哪个基类构造、为何调用该构造 **：

```c
// 调用1：继承基类无参构造
vwop obj1; 
// 调用2：继承基类波特率构造
vwop obj2(9600); 
// 调用3：继承基类核心构造（long+init）
vwop obj3(0x1000L, 1); 
// 调用4：继承基类新增构造（port+init+校验位）
vwop obj4(0x1000L, 1, 'E'); 
// 调用5：子类自定义扩展构造
vwop obj5(0x1000L, 1, 3); 
```

