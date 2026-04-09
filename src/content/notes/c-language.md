---
title: C语言学习笔记
tags: [C语言, 编程基础]
date: 2024-01-10
---

# C语言

## 指针

### 指针与数组

数组就是指针

定义一个数组：`int a[]={0x33, 0x34, 0x35};`

相等于

> `#include <stdlib.h>`
>
> `int* a;`
>
> `a = malloc(3*4); //划分内存`
>
> `*a = 0x33;`
>
> `*(a+1) = 0x34;`
>
> `*(a+2) = 0x35;`

### 指针的应用

- #### 传递参数

1. 使用==指针传递大容量的参数==，主函数和子函数使用的是同一套数据，避免了参数传递过程中的数据复制，提高了运行效率，减少了内存占用
2. 使用==指针传递输出参数==，利用主函数和子函数使用同一套数据的特性，实现数据的返回，可实现==多返回值函数==的设计

- #### 传递返回值

将模块内的共有部分返回，让主函数持有模块的“句柄”，便于程序对指定对象的操作

- #### 直接访问物理地址下的数据

1. 访问硬件指定内存下的数据，如设备ID号等
2. 将复杂格式的数据转换为字节，方便通信与储存

#### 案例1 传递参数

```C
#include <stdio.h>

int FindMax(int *arr)
{
	int max = arr[0];
	for (int i = 0; i < 7;i++)
	{
		if (arr[i] > max)
		{
			max = arr[i];
		}
	}
	return max;
}

int main(void)
{
	int a[] = { 1, 2, 40, 4, 5, 6, 7 };
	int Max;
	Max = FindMax(a);
	printf("Max = %d\n", Max);
	return 0;
}
```

#### 案例2 多返回值函数实现

``` C
#include <stdio.h>
//数组在函数中的形参是指针，用起来却不用解地址，其他的都需要用解地址符*
void FindMaxandCount(const int* arr, int* count, int* Max)
{
	*Max = arr[0];
	for (int i = 0; i < 7;i++)
	{
		if (arr[i] > *Max)
		{
			*Max = arr[i];
			*count = 1;
		}
		else if (arr[i] == *Max)
		{
			(*count)++;
		}
	}
}

int main(void)
{
	int a[] = { 1, 2, 40, 4, 5, 40, 7 };
	int Max;
	int count = 0;

	FindMaxandCount(a, &count, &Max);

	printf("count = %d\n", count);
	printf("Max = %d\n", Max);
	return 0;
}
```




### 注意事项

- 在对指针取内容之前，一定要保证指针指在了合法的位置，否则将会导致程序出现不可预知的错误
- 同级指针之间才能相互赋值，跨级赋值将对导致编译器报错或警告

## 预编译

### #if #else #endif

表示如果符合了if后面的条件那就是if后面的语句有效，否则#else 后面的语句有效

``` C
　　#if defined(标识) //如果定义了标识

　　//要执行的指令

　　#else

　　//要执行的指令

　　#endif
```

### #define

该指令有三种用法:

　　第一种是定义标识，标识有效范围为整个程序，形如#define XXX，常与#if配合使用；

　　第二种是定义常数，如#define max 100，则max代表100（这种情况下使用const定义常数更好，原因见注1）；

　　第三种是定义"函数"，如#define get_max(a, b) ((a)>(b)?(a):(b)) 则以后使用get_max(x,y)就可以得到x和y中较大的数（这种方法存在一些弊病，见注2）

​	注1：因为：const常量有数据类型，而宏常量没有数据类型。编译器可以对前者进行类型安全检查，而对后者只进行字符替换，没有类型安全检查，并且在字符替换时可能会产生意料不到的错误（边际效应）。

​	注2：例如get_max(a++, b)时，a++会被执行多少次取决于a和b的大小！所以建议还是用内联函数而不是这种方法提高速度。虽然有这样的弊病，但这种方法的确非常灵活，因为a和b可以是各种数据类型。

### #include

该指令指示编译器将xxx.xxx文件的全部内容插入此处。若用<>括起文件则在系统的INCLUDE目录中寻找文件，若用" "括起文件则在当前目录中寻找文件。一般来说，该文件是后缀名为"h"或"hpp"的头文件。

　　注意：<>不会在当前目录下搜索头文件，如果我们不用<>而用""把头文件名扩起，其意义为在先在当前目录下搜索头文件，再在系统默认目录下搜索。

## 关键字 

### volatile

作用相当于const，但要理解volatile的==特殊点==之前要明白==编译器==的工作

编译器在看到如下代码之后

``` c
cal = x;
val = x;
```

会把x的值放在高速缓存，以优化方案。但是这是如果是多线程，其他线程改变x的之后，就会造成数据不一致，加上vilatile就是告诉编译器==不要使用高速缓存，依旧从原地址取值==

### Static

1. 隐藏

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



2. 把变量存储在静态存储区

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

3. 默认初始化为0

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



## 枚举类型

### enum常量

相当于值这整型数组，==只要能使用整型常量的地方就可以使用枚举常量==。

#### enum赋值

##### 默认值

``` c
enum kids {nippo, nino, catio, skiipy}; //catio的值就是2，整个数组就是0 1 2 3
```

##### 赋值

```C
enum levels {low = 100, medium = 500, high = 2000};
enum feline {cat, dog = 10, doll , doller}; //0 10 11 12
```

#### enum用法

使用enum是为了程序的可读性和可维护性，在switch中经常使用整数作为条件，但是1,2,3这些数字难以表示含义，使用enum赋值之后，在switch中就可以用blue,red等一系列有含义的字符表示数字

