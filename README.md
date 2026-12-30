# 幸福工厂 · 产线规划器

独立中文静态页。当前已完成数据整理，以及可离线查询的配方图鉴、设备速度、物流速度和科技勾选。

## 打开方式

直接双击 `index.html`。也可以把整个目录放到 Nginx。

本地核对可执行：

```bash
node tests/data-check.mjs
node tests/solver-check.mjs
```

页面运行时不访问网络，也不依赖后端。

## 更新数据

本机不需要安装游戏。以后游戏升到 1.3、1.4 时，重新执行：

```bash
node tools/update-data.mjs
```

它会：

1. 下载公开数据源到 `tools/cache`
2. 用 `tools/build-data.mjs` 交叉核对并生成 `data/game-data.js`

如果某个网站暂时无法访问，可以保留上次缓存，再单独执行：

```bash
node tools/build-data.mjs
```

游戏安装目录中的 `CommunityResources/Docs` 以后可以作为可选更新源，目前不是前置条件。

## 当前范围

- 已完成：全物料 / 配方 / 科技图鉴，别名搜索，设备与物流速度，按游戏结构展示的科技解锁，固体产线自动选路
- 未完成：物料流向图、详细接线、多方案管理

圣诞活动配方在现有公开 1.2 数据包中尚未收录，页面会标明缺失，不会编造。
