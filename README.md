# 抖音聊天自动抓取与 AI 自动回复工具

## 一、启动项目

### 1. 填入千问 API

启动项目后，在配置页面填写千问 API。

> 当前仅支持 **千问 API**  
> 创建千问 API 时，请不要选择「自定义」类型。

![配置页面](https://github.com/user-attachments/assets/f9edb462-5124-4bd7-8d3e-e556df4c9523)


---

## 二、复制脚本配置

1. 在项目配置页面中：

   - 点击 **开启抖音聊天自动抓取与回复**
   - 点击 **复制脚本助手代码**

复制生成的脚本代码，后续安装到浏览器插件中。


![脚本配置页面](https://github.com/user-attachments/assets/b2d903b4-eb8c-43a5-9c44-639782c237ee)


---

## 三、安装浏览器插件（篡改猴）

### 1. 安装 Tampermonkey（篡改猴）

<span style="color:red;font-size:18px;font-weight:bold;">
在 Google Chrome 浏览器安装：
</span>
Tampermonkey（篡改猴）

安装完成后：

1. 打开 Tampermonkey 插件管理页面
2. 创建新的用户脚本
3. 删除默认代码
4. 粘贴刚刚复制的脚本助手代码
5. 保存脚本
6. <img width="2455" height="859" alt="image" src="https://github.com/user-attachments/assets/fe9d5110-061f-4cab-ba34-1f8e5e3b1ad8" />



---

## 四、启动自动回复

操作步骤：

1. 打开抖音聊天窗口
2. 点击插件中的「开启」
3. 等待脚本加载

开启后即可实现：

- ✅ 自动抓取聊天消息
- ✅ 调用千问 AI 分析回复
- ✅ 自动发送回复内容


---

## 注意事项

1. 使用前请确保：
   - 千问 API 已正确配置
   - 浏览器已安装 Tampermonkey
   - 脚本已经启用

2. 当前版本仅支持：
   - 千问 API

3. 千问 API 创建时：
   - 不要选择自定义模型配置


---

## 使用流程总结

```
启动项目
npm install
npm run dev
    ↓
填写千问 API
    ↓
开启抖音聊天自动抓取与回复
    ↓
复制脚本助手代码
    ↓
Chrome 安装 Tampermonkey
    ↓
创建并粘贴脚本
    ↓
打开抖音聊天窗口
    ↓
点击开启
    ↓
AI 自动回复
```
