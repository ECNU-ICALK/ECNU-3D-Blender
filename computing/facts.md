# 《差一个孔》｜沿着时间轴读史料

**真有过靠眼睛找错孔的人吗？** 有。华东师大的工作人员曾替用户检查、修补纸带。片中那道从 55 变成 66 的题，则是为解释这门本领设计的故事。

想先读华师大的部分，可以从 [王西靖的数学系回忆](https://math.ecnu.edu.cn/wsysx/huanglp3.html) 和 [应吉康的调试中心回忆](https://cs.ecnu.edu.cn/ad/6b/c42274a568683/pagem.htm) 读起。时间按片中章节起点标注。

## 00:00　差一个孔

把问题留到 **02:45** 再揭晓。先想一想，如果机器准确执行了每一步，答案怎么还会错？

## 00:21　谁来记住进位

- [中国珠算](https://ich.unesco.org/en/RL/zhusuan-knowledge-and-practices-of-mathematical-calculation-through-the-abacus-00853)用算珠的位置表示数值。镜头接着把同一次进位交给十进制数轮，个位回零，十位加一。
- [提花机的穿孔卡](https://www.scienceandindustrymuseum.org.uk/sites/default/files/2021-12/SIM_LargePrintBook_TextilesGallery_UpperLevel_Book2-compressed.pdf#page=46)决定织物图案。巴贝奇设想用卡片指挥运算，英国科学博物馆收藏了[分析机卡片](https://collection.sciencemuseumgroup.org.uk/objects/co62248/punched-cards-for-babbages-analytical-engine)和[试制部件](https://collection.sciencemuseumgroup.org.uk/objects/co62245/babbages-analytical-engine-1834-1871-trial-model-analytical-engines)。1843 年，洛夫莱斯在[笔记 G](https://www.fourmilab.ch/babbage/sketch.html#NoteG)中列出计算伯努利数的步骤。

## 01:06　给机器换一道题

- **1936 年**　图灵在[论文第 6、7 节](https://www.cs.virginia.edu/~robins/Turing_Paper_1936.pdf#page=12)讨论通用计算机如何读取另一台机器的描述，模拟它的运算。
- **1946—1948 年**　ENIAC 有[近 1.8 万只电子管](https://almanac.upenn.edu/archive/v42/n19/020696.html)，最早的[六位女性程序员](https://penntoday.upenn.edu/2006-03-16/record/record-totally-wired)靠接线和设置开关编程。1948 年 6 月 21 日，曼彻斯特大学的 [Baby](https://curation.cs.manchester.ac.uk/computer50/www.computer50.org/mark1/mark1intro.html) 成功运行存放在电子存储器中的程序。
- **1947 年起**　从晶体管到集成电路，可查[计算机历史博物馆的半导体年表](https://www.computerhistory.org/siliconengine/timeline/)。片中的金属帽晶体管与双列直插件展示后来普及的封装。

## 01:45　北京与上海的两条路

| 1958 年 | 机器做了什么 |
| --- | --- |
| 北京 · 数字计算 | 8 月 1 日，我国第一台通用数字电子计算机 103 机已能运行短程序。见[中科院计算所所史](https://ict.cas.cn/jssgk/lsyg/)。 |
| 上海 · 模拟计算 | 华东师大数学系计算机制造班师生与工厂合作，试制出能解常微分方程的模拟电子计算机。学生名单中有**刘淦澄**。见[王西靖回忆第一节](https://math.ecnu.edu.cn/wsysx/huanglp3.html)。 |

**1971 年**　英特尔推出 4004，把 4 位中央处理器集成在一块芯片上。[史密森尼馆藏](https://americanhistory.si.edu/collections/object/nmah_713495)记录了它的 16 脚陶瓷封装，也可对照 [4004 复原项目中的实物照片](https://4004.com/)。

## 02:14　数学馆三楼

[王西靖的回忆](https://math.ecnu.edu.cn/wsysx/huanglp3.html)把两支队伍区分得很清楚。

- **1972 年，数学馆三楼西侧**　当年的制造班学生刘淦澄已担任数学系造机组组长。仿制 X-2 时，他管运算控制，边善裕管内存，周行武管外部设备。
- **1974 年，北京故宫展览会**　校内另一个研制组由陶增乐负责，以物理系和校办工厂为主，参与[全国联合研制 DJS-130](https://ict.cas.cn/liguojiewenxuan_162523/wzlj/lgjkp/201912/t20191227_5476779.html)。据王西靖回忆，当年 8 月，黄丽萍在展览现场用 BASIC 解题。

## 02:45　把纸带举到灯下

**史实**　应吉康在[调试中心建设回眸](https://cs.ecnu.edu.cn/ad/6b/c42274a568683/pagem.htm)（[备用链接](https://www.cs.ecnu.edu.cn/ad/6b/c42274a568683/pagem.htm)）中记述，全国 DJS-100 系列计算机软件调试中心于 1978 年开始筹建。机房设在物理楼四楼，配有 DJS-130。工作人员能直接看懂纸带上的二进制码，查找多打或漏打的孔。

**虚构算例**　按 [ASCII 编码表](https://datatracker.ietf.org/doc/html/rfc20)，字符 `0` 和 `1` 写成八位分别是 `00110000` 和 `00110001`。只改求和上限的末位字符，`10` 就成了 `11`，多加的 11 让 55 变成 66。影片简化了纸带的孔位排列，未复现某台设备的实际编码与校验方式。

**建系日期**　王西靖文首写作 1978 年。影片采用[陶增乐、刘淦澄、黄国兴文中所附教育部批文](https://cs.ecnu.edu.cn/60/42/c42274a548930/pagem.htm)和[学校公告](https://www.ecnu.edu.cn/info/1094/62704.htm)一致记载的 **1979 年 5 月 7 日**。当时学校名为上海师范大学，[1980 年恢复原名](https://www.ecnu.edu.cn/wzcd/xxgk/xsyg.htm)。

## 03:23　从个人电脑到万维网

1981 年，[IBM 推出 5150 个人电脑](https://www.ibm.com/history/personal-computer)。1989 年 3 月，蒂姆·伯纳斯－李在 CERN 写下[万维网首份提案](https://home.cern/science/computing/the-birth-of-the-web/short-history-web/)。1994 年 4 月 20 日，中国通过 [64 千比特／秒国际专线](https://cnic.cas.cn/jdtw/zxyw/202404/t20240422_7127250.html)全功能接入国际互联网。

## 03:59　如果学生答错了

2017 年，[《Attention Is All You Need》](https://proceedings.neurips.cc/paper/2017/hash/3f5ee243547dee91fbd053c1c4a845aa-Abstract.html)提出 Transformer 架构。2023 年，华东师大[组建新的计算机科学与技术学院](https://www.ecnu.edu.cn/info/1094/62704.htm)，片中镜头回到中北校区的[理科大楼](https://cs.ecnu.edu.cn/jys/listm.htm)。同年学校[开源教育大模型 EduChat](https://www.ecnu.edu.cn/info/1094/65107.htm)，探索启发式教学。片尾的追问为教学情境设计，未引用 EduChat 的实际回答。

## 04:48　制作与史料

画面采用三维建模和动画示意。机械传动、分析机、机房陈设和人物动作均有艺术处理。史料可核对年代、地点、分工与事件，无法据此确认人物容貌、当时的布置或每一个操作细节。
