# Fate Ring · 命运之环

[打开在线牌桌](https://vanbuster.github.io/tarot-fate-ring/)

选好时间三牌、每日一牌或两难抉择，用鼠标、触屏、键盘或可选的摄像头手势抽牌。使用纸牌时，点「读实体牌」逐位输入牌名与正逆位，得到同一套解读。

「AI 解牌设置」支持连接个人 DeepSeek API 密钥。页面只在当前页面内存中保留密钥，直接向 DeepSeek 官方发送问题、牌位、牌面和对话上下文，费用由密钥所属账户承担。关闭连接或刷新页面后需重新输入。也可直接使用浏览器内置的本地牌义。模型解读会给出推荐追问，可接着讨论同一组牌。

结果页点「查看原画」打开高清牌面，正逆位与实抽一致。「记下这次牌局」可保存抽牌、解读、追问和自己的观察，首页「牌局手记」可以回看。手记保存在当前浏览器。

静态入口是 `index.html`，界面代码在 `ui/`，网页插画在 `assets/web/`，原始牌面和来源在 `back/`，手势模型、运行时及许可证在 `vendor/hands/`。

[原项目](https://github.com/harper1145201646-pixel/Fate-Ring) · [牌面来源](./back/ATTRIBUTION.md)

抽牌时，拖动速度决定星轨的长度和方向。长按聚光后，牌沿弧线翻开并飞到对应牌位；结果依次揭幕，点击缩略图可展开高清原画。可选音效由浏览器本地合成。系统开启「减少动态效果」时直接显示结果。

牌环和抽牌动效共用一张靛金矢量牌背，可查看可编辑的图稿及其中开放素材的作者与许可。[新版牌背 SVG](./assets/web/backs/celestial.svg) · [素材署名](./assets/web/backs/ATTRIBUTION.md)

如果想研究传统塔罗牌背，Woodcut Tarot 提供了 CC0 的马赛塔罗牌组，其中包括 Jean Noblet 风格的星格牌背。[星格牌背源文件](https://github.com/SONDLecT/woodcut-tarot/blob/e017dd5c8eb6991b53325f69c53acd9568d63201/cards/back.svg) · [项目许可](https://github.com/SONDLecT/woodcut-tarot/blob/e017dd5c8eb6991b53325f69c53acd9568d63201/LICENSE)

轻点侧面的牌，它会转到中央；再轻点中央牌即可抽取，也可点「抽取此牌」或长按。左右箭头可以连续切牌，转动途中也能反向或拖动。最后一张落定后，同一组牌会从牌桌下方的牌位移动到解读页。开启系统的「减少动态效果」会直接就位。
