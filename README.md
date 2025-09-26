# node-sea-demo

SEA（Single Executable Applications，单文件可执行应用程序）是一项实验性功能，它允许将 Node.js 应用及其所有依赖项都打包成一个单一的可执行
文件，方便在没有安装 Node.js 环境的机器上部署和运行。目前仅支持 CommonJS 模块。

## 步骤

参见文件夹 `hello`

1. 准备 Node.js 应用，例如一个 `hello.js` 文件
2. 创建一个配置文件 `sea-config.json`，指明文件入口 `main: "hello.js"` 和输出二进制文件名 `output: "hello.blob"`
3. 生成 SEA blob 文件 `node --experimental-sea-config sea-config.json`
4. 复制 node.js 二进制文件 `cp $(command -v node) hello`
5. 删除 node.js 二进制文件中旧的签名 `codesign --remove-signature hello`
6. 通过 postject 将应用二进制注入到 node.js 二进制文件中 `npx postject hello NODE_SEA_BLOB hello.blob --sentinel-fuse NODE_SEA_FUSE_fce680ab2cc467b6e072b8b5df1996b2 --macho-segment-name NODE_SEA`
7. 给注入后的二进制文件重新签名 `codesign --sign - hello`
8. 单个可执行文件即可运行 `./hello`

## 快捷脚本

`build.js` 将上述步骤封装成脚本，先准备应用 `demo.js` 及配置文件 `sea-config-demo.json`，然后运行 `node build.js demo` 即可生成 `demo.blob` 和可执行文件 `demo`

## 配置文件

[文档](https://nodejs.cn/api/single-executable-applications/blob.html)

配置文件名称不限，通常使用 `sea-config.json`，常用配置如下：

```json
{
  "main": "hello.js", // 应用入口
  "output": "hello.blob", // 输出应用二进制文件名
  "disableExperimentalSEAWarning": true, // 是否关闭试验性警告，默认false
  "assets": {
    // 可选，应用中使用的资源
    "index.html": "/path/to/index.html",
    "a.dat": "/path/to/a.dat",
    "b.txt": "/path/to/b.txt"
  }
}
```

## assets

assets 字段用于指明应用中用到的资源。

其中 key 值作为资源注册的名称，最终给 sea.getRawAsset 使用，value 是资源在磁盘中的真实相对或绝对路径，在构建时会将资源复制到应有的二进制文件中。

在运行阶段，SEA中只存在 key 与资源二进制内容的映射，即应用代码中，通过 `sea.getRawAsset()` 获取预先复制的资源，如通过 `Buffer.from(sea.getRawAsset('index.html')).toString()` 获取 html 字符串，通过 `Buffer.from(sea.getRawAsset('asd.js'))` 获取 js 文件的二进制内容。

如果应用起了网络服务，并通过网络获取资源，那在html文件中请求的资源路径需要转换成对应的二进制资源，如请求 `/public/a.css`，在应用中首先要找到 `/public/a.css` 对应的资源注册的名称，如 `a.css`，然后通过 `sea.getRawAsset('a.css')` 获取资源，最后再将资源返回给浏览器 `res.end(Buffer.from(sea.getRawAsset('a.css')))`。

具体示例可参考 `server.js`。