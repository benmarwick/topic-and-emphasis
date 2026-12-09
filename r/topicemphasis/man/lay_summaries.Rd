% Written by data-raw/lay_summaries_package.R from data/corpora/lay_summaries.jsonl. Do not edit by hand.
\encoding{UTF-8}
\name{lay_summaries}
\alias{lay_summaries}
\docType{data}
\title{Research abstracts and their plain-language summaries}
\description{
The abstract and the plain-language summary of 80 research papers: 40 from
\emph{eLife}, whose digests are written by the journal's editors with the
authors, and 40 from \emph{PLOS Biology} and \emph{PLOS Computational
Biology}, whose author summaries are written by the authors. 160 texts in all,
published from 2013 to 2019, ready for \code{\link{te_analyse}}.
}
\usage{lay_summaries}
\format{
A data frame with 160 rows, one for each text, and 11 columns:
\describe{
  \item{doc_id}{The article and the kind of text, such as \code{"elife-03881-abstract"}.}
  \item{article}{The article: eLife's number, or the last part of the PLOS DOI.}
  \item{journal}{\code{"eLife"}, \code{"PLOS Biology"} or \code{"PLOS Computational Biology"}.}
  \item{kind}{\code{"abstract"} or \code{"summary"}.}
  \item{writer}{Who wrote the summary: \code{"editors"} (eLife) or \code{"authors"} (PLOS). The same for both texts of a paper.}
  \item{year}{The year the article was published.}
  \item{doi}{The article's DOI.}
  \item{title}{The article's title.}
  \item{authors}{The article's authors, as "Surname, Given names", separated by semicolons.}
  \item{licence}{The article's licence, as its link, or \code{"CC BY (version not stated)"} where the article names the Creative Commons Attribution License in words only.}
  \item{text}{The text, with paragraphs separated by a blank line.}
}
}
\details{
The papers were drawn at random, with a fixed seed, from every eLife research
article of 2013 to 2019 and every article of the two PLOS journals of those
years: six papers a year from each source for 2013 to 2017, and five a year
for 2018 and 2019. An article was set aside if it was not a research article,
was not under a Creative Commons Attribution licence, had no summary, had a
structured abstract or mathematics in either text, or had a text under 80
words. The script that drew them, and the record of every article it looked
at, are in the package's repository (\file{r/topicemphasis/data-raw/} and
\file{data/corpora/}).

Each text is as published, taken from the article's JATS XML, with two
changes: inline markup is flattened to plain text, and the DOI lines that
older eLife XML places in each abstract and digest are removed.

The design pairs each abstract with its summary, but it cannot separate who
wrote the summary from where it appeared: eLife's editors and PLOS's authors
differ in both.
}
\source{
eLife: the eLife API and \url{https://github.com/elifesciences/elife-article-xml}.
PLOS: Crossref and the article files at journals.plos.org.
}
\section{Licence and credit}{
Every text is under a Creative Commons Attribution licence (CC BY 4.0 for 67 papers, CC BY 3.0 for 8 papers, CC BY with no version stated for 5 papers), which
allows it to be shared and adapted with credit to its authors. The texts are
shared here under the same licence as their articles. The papers are:
\enumerate{
  \item Zhou, Haiying; Kaplan, Tommy; Li, Yan; Grubisic, Ivan; Zhang, Zhengjian; Wang, P Jeremy; Eisen, Michael B; Tjian, Robert (2013). Dual functions of TAF7L in adipocyte differentiation. \emph{eLife}. CC BY 3.0. \doi{10.7554/eLife.00170}
  \item Kerenyi, Marc A; Shao, Zhen; Hsu, Yu-Jung; Guo, Guoji; Luc, Sidinh; O'Brien, Kassandra; Fujiwara, Yuko; Peng, Cong; Nguyen, Minh; Orkin, Stuart H (2013). Histone demethylase Lsd1 represses hematopoietic stem and progenitor cell signatures during blood cell maturation. \emph{eLife}. CC BY 3.0. \doi{10.7554/eLife.00633}
  \item O'Donoghue, Geoff P; Pielak, Rafal M; Smoligovets, Alexander A; Lin, Jenny J; Groves, Jay T (2013). Direct single molecule measurement of TCR triggering by agonist pMHC in living primary T cells. \emph{eLife}. CC BY 3.0. \doi{10.7554/eLife.00778}
  \item Lee, Jonghyeob; Sugiyama, Takuya; Liu, Yinghua; Wang, Jing; Gu, Xueying; Lei, Ji; Markmann, James F; Miyazaki, Satsuki; Miyazaki, Jun-ichi; Szot, Gregory L; Bottino, Rita; Kim, Seung K (2013). Expansion and conversion of human pancreatic ductal cells into insulin-secreting endocrine cells. \emph{eLife}. CC BY 3.0. \doi{10.7554/eLife.00940}
  \item Jin, Yunyun; Xu, Jinjin; Yin, Meng-Xin; Lu, Yi; Hu, Lianxin; Li, Peixue; Zhang, Peng; Yuan, Zengqiang; Ho, Margaret S; Ji, Hongbin; Zhao, Yun; Zhang, Lei (2013). Brahma is essential for Drosophila intestinal stem cell proliferation and regulated by Hippo signaling. \emph{eLife}. CC BY 3.0. \doi{10.7554/eLife.00999}
  \item Ahmad, Sadeem; Routh, Satya Brata; Kamarthapu, Venu; Chalissery, Jisha; Muthukumar, Sowndarya; Hussain, Tanweer; Kruparani, Shobha P; Deshmukh, Mandar V; Sankaranarayanan, Rajan (2013). Mechanism of chiral proofreading during translation of the genetic code. \emph{eLife}. CC BY 3.0. \doi{10.7554/eLife.01519}
  \item Williams, Byron C; Filter, Joshua J; Blake-Hodek, Kristina A; Wadzinski, Brian E; Fuda, Nicholas J; Shalloway, David; Goldberg, Michael L (2014). Greatwall-phosphorylated Endosulfine is both an inhibitor and a substrate of PP2A-B55 heterotrimers. \emph{eLife}. CC BY 3.0. \doi{10.7554/eLife.01695}
  \item Beznoussenko, Galina V; Parashuraman, Seetharaman; Rizzo, Riccardo; Polishchuk, Roman; Martella, Oliviano; Di Giandomenico, Daniele; Fusella, Aurora; Spaar, Alexander; Sallese, Michele; Capestrano, Maria Grazia; Pavelka, Margit; Vos, Matthijn R; Rikers, Yuri GM; Helms, Volkhard; Mironov, Alexandre A; Luini, Alberto (2014). Transport of soluble proteins through the Golgi occurs by diffusion via continuities across cisternae. \emph{eLife}. CC BY 3.0. \doi{10.7554/eLife.02009}
  \item Brankatschk, Marko; Dunst, Sebastian; Nemetschke, Linda; Eaton, Suzanne (2014). Delivery of circulating lipoproteins to specific neurons in the Drosophila brain regulates systemic insulin signaling. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.02862}
  \item van Bragt, Maaike PA; Hu, Xin; Xie, Ying; Li, Zhe (2014). RUNX1, a transcription factor mutated in breast cancer, controls the fate of ER-positive mammary luminal cells. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.03881}
  \item Lorenz, David R; Meyer, Lauren F; Grady, Patrick J R; Meyer, Michelle M; Cam, Hugh P (2014). Heterochromatin assembly and transcriptome repression by Set1 in coordination with a class II histone deacetylase. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.04506}
  \item Sun, Qian; Srinivas, Kalyan V; Sotayo, Alaba; Siegelbaum, Steven A (2014). Dendritic Na+ spikes enable cortical input to drive action potential output from hippocampal CA2 pyramidal neurons. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.04551}
  \item Hanson, M Gartz; Wilde, Jonathan J; Moreno, Rosa L; Minic, Angela D; Niswander, Lee (2015). Potassium dependent rescue of a myopathy with core-like structures in mouse. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.02923}
  \item Sachs, Lena; Chen, Yen-Ta; Drechsler, Axel; Lynch, Jeremy A; Panfilio, Kristen A; Lässig, Michael; Berg, Johannes; Roth, Siegfried (2015). Dynamic BMP signaling polarized by Toll patterns the dorsoventral axis in a hemimetabolous insect. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.05502}
  \item Johnston, Jamie; Lagnado, Leon (2015). General features of the retinal connectome determine the computation of motion anticipation. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.06250}
  \item Choe, Youngshik; Huynh, Trung; Pleasure, Samuel J (2015). Epithelial cells supply Sonic Hedgehog to the perinatal dentate gyrus via transport by platelets. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.07834}
  \item Akiyama, Koichiro; Mizuno, Shinya; Hizukuri, Yohei; Mori, Hiroyuki; Nogi, Terukazu; Akiyama, Yoshinori (2015). Roles of the membrane-reentrant β-hairpin-like loop of RseP protease in selective substrate cleavage. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.08928}
  \item Bao, Pinglei; Purington, Christopher J; Tjan, Bosco S (2015). Using an achiasmic human visual system to quantify the relationship between the fMRI BOLD signal and neural response. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.09600}
  \item Gehre, Lena; Gorgette, Olivier; Perrinet, Stéphanie; Prevost, Marie-Christine; Ducatez, Mathieu; Giebel, Amanda M; Nelson, David E; Ball, Steven G; Subtil, Agathe (2016). Sequestration of host metabolism by an intracellular pathogen. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.12552}
  \item Krishnan, Anjali; Woo, Choong-Wan; Chang, Luke J; Ruzic, Luka; Gu, Xiaosi; López-Solà, Marina; Jackson, Philip L; Pujol, Jesús; Fan, Jin; Wager, Tor D (2016). Somatic and vicarious pain are represented by dissociable multivariate brain patterns. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.15166}
  \item Yu, Yue; Huang, Rui; Ye, Jie; Zhang, Vivian; Wu, Chao; Cheng, Guo; Jia, Junling; Wang, Liming (2016). Regulation of starvation-induced hyperactivity by insulin and glucagon signaling in adult Drosophila. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.15693}
  \item Lim, Cherry; Takahashi, Emi; Hongsuwan, Maliwan; Wuthiekanun, Vanaporn; Thamlikitkul, Visanu; Hinjoy, Soawapak; Day, Nicholas PJ; Peacock, Sharon J; Limmathurotsakul, Direk (2016). Epidemiology and burden of multidrug-resistant bacterial infection in a developing country. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.18082}
  \item Wood, C David; Veenstra, Hildegonda; Khasnis, Sarika; Gunnell, Andrea; Webb, Helen M; Shannon-Lowe, Claire; Andrews, Simon; Osborne, Cameron S; West, Michelle J (2016). MYC activation and BCL2L11 silencing by a tumour virus through the large-scale reconfiguration of enhancer-promoter hubs. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.18270}
  \item Qu, Fangfei; Lorenzo, Damaris N; King, Samantha J; Brooks, Rebecca; Bear, James E; Bennett, Vann (2016). Ankyrin-B is a PI3P effector that promotes polarized α5β1-integrin recycling via recruiting RabGAP1L to early endosomes. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.20417}
  \item Pearce, Kaycey; Cai, Diancai; Roberts, Adam C; Glanzman, David L (2017). Role of protein synthesis and DNA methylation in the consolidation and maintenance of long-term memory in Aplysia. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.18299}
  \item Fischer, Caleb N; Trautman, Eric P; Crawford, Jason M; Stabb, Eric V; Handelsman, Jo; Broderick, Nichole A (2017). Metabolite exchange between microbiome members produces compounds that influence Drosophila behavior. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.18855}
  \item Dumollard, Rémi; Minc, Nicolas; Salez, Gregory; Aicha, Sameh Ben; Bekkouche, Faisal; Hebras, Céline; Besnardeau, Lydia; McDougall, Alex (2017). The invariant cleavage pattern displayed by ascidian embryos depends on spindle positioning along the cell's longest axis in the apical plane and relies on asynchronous cell divisions. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.19290}
  \item Wang, Wei; Zhao, Wan; Li, Jing; Luo, Lan; Kang, Le; Cui, Feng (2017). The c-Jun N-terminal kinase pathway of a vector insect is activated by virus capsid protein and promotes viral replication. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.26591}
  \item Le Garrec, Jean-François; Domínguez, Jorge N; Desgrange, Audrey; Ivanovitch, Kenzo D; Raphaël, Etienne; Bangham, J Andrew; Torres, Miguel; Coen, Enrico; Mohun, Timothy J; Meilhac, Sigolène M (2017). A predictive model of asymmetric morphogenesis from 3D reconstructions of mouse heart looping dynamics. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.28951}
  \item Heintzman, Peter D; Zazula, Grant D; MacPhee, Ross DE; Scott, Eric; Cahill, James A; McHorse, Brianna K; Kapp, Joshua D; Stiller, Mathias; Wooller, Matthew J; Orlando, Ludovic; Southon, John; Froese, Duane G; Shapiro, Beth (2017). A new genus of horse from Pleistocene North America. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.29944}
  \item Steck, Kathrin; Walker, Samuel J; Itskov, Pavel M; Baltazar, Célia; Moreira, José-Maria; Ribeiro, Carlos (2018). Internal amino acid state modulates yeast taste neurons to support protein homeostasis in Drosophila. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.31625}
  \item Ray, Thomas A; Roy, Suva; Kozlowski, Christopher; Wang, Jingjing; Cafaro, Jon; Hulbert, Samuel W; Wright, Christopher V; Field, Greg D; Kay, Jeremy N (2018). Formation of retinal direction-selective circuitry initiated by starburst amacrine cell homotypic contact. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.34241}
  \item Garcia-Castillo, Maria Daniela; Chinnapen, Daniel J-F; te Welscher, Yvonne M; Gonzalez, Rodrigo J; Softic, Samir; Pacheco, Michele; Mrsny, Randall J; Kahn, C Ronald; von Andrian, Ulrich H; Lau, Jesper; Pentelute, Bradley L; Lencer, Wayne I (2018). Mucosal absorption of therapeutic peptides by harnessing the endogenous sorting of glycosphingolipids. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.34469}
  \item Sepulveda, Guadalupe; Antkowiak, Mark; Brust-Mascher, Ingrid; Mahe, Karan; Ou, Tingyoung; Castro, Noemi M; Christensen, Lana N; Cheung, Lee; Jiang, Xueer; Yoon, Daniel; Huang, Bo; Jao, Li-En (2018). Co-translational protein targeting facilitates centrosomal recruitment of PCNT during centrosome maturation in vertebrates. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.34959}
  \item Swinburne, Ian A; Mosaliganti, Kishore R; Upadhyayula, Srigokul; Liu, Tsung-Li; Hildebrand, David G C; Tsai, Tony Y -C; Chen, Anzhi; Al-Obeidi, Ebaa; Fass, Anna K; Malhotra, Samir; Engert, Florian; Lichtman, Jeff W; Kirchhausen, Tomas; Betzig, Eric; Megason, Sean G (2018). Lamellar projections in the endolymphatic sac act as a relief valve to regulate inner ear pressure. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.37131}
  \item Garcés Suárez, Yasel; Martínez, Jose L; Torres Hernández, David; Hernández, Haydee Olinca; Pérez-Delgado, Arianna; Méndez, Mayra; Wood, Christopher D; Rendon-Mancha, Juan Manuel; Silva-Ayala, Daniela; López, Susana; Guerrero, Adán; Arias, Carlos F (2019). Nanoscale organization of rotavirus replication machineries. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.42906}
  \item Davies, Neil Martin; Hill, W David; Anderson, Emma L; Sanderson, Eleanor; Deary, Ian J; Davey Smith, George (2019). Multivariable two-sample Mendelian randomization estimates of the effects of intelligence and education on health. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.43990}
  \item Hanson, Mark Austin; Dostálová, Anna; Ceroni, Camilla; Poidevin, Mickael; Kondo, Shu; Lemaitre, Bruno (2019). Synergy and remarkable specificity of antimicrobial peptides in vivo using a systematic knockout approach. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.44341}
  \item Wei, Lu; Al Oustah, Amir; Blader, Patrick; Roussigné, Myriam (2019). Notch signaling restricts FGF pathway activation in parapineal cells to promote their collective migration. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.46275}
  \item Nakagaki-Silva, Erick E; Gooding, Clare; Llorian, Miriam; Jacob, Aishwarya G; Richards, Frederick; Buckroyd, Adrian; Sinha, Sanjay; Smith, Christopher WJ (2019). Identification of RBPMS as a mammalian smooth muscle master splicing regulator via proximity of its gene with super-enhancers. \emph{eLife}. CC BY 4.0. \doi{10.7554/eLife.46327}
  \item Milde, Stefan; Gilley, Jonathan; Coleman, Michael P. (2013). Subcellular Localization Determines the Stability and Axon Protective Capacity of Axon Survival Factor Nmnat2. \emph{PLOS Biology}. CC BY with no version stated. \doi{10.1371/journal.pbio.1001539}
  \item Demogines, Ann; Abraham, Jonathan; Choe, Hyeryun; Farzan, Michael; Sawyer, Sara L. (2013). Dual Host-Virus Arms Races Shape an Essential Housekeeping Protein. \emph{PLOS Biology}. CC BY with no version stated. \doi{10.1371/journal.pbio.1001571}
  \item New, Aaron M.; Cerulus, Bram; Govers, Sander K.; Perez-Samper, Gemma; Zhu, Bo; Boogmans, Sarah; Xavier, Joao B.; Verstrepen, Kevin J. (2014). Different Levels of Catabolite Repression Optimize Growth in Stable and Variable Environments. \emph{PLOS Biology}. CC BY 4.0. \doi{10.1371/journal.pbio.1001764}
  \item Ashton-Beaucage, Dariel; Udell, Christian M.; Gendron, Patrick; Sahmi, Malha; Lefrançois, Martin; Baril, Caroline; Guenier, Anne-Sophie; Duchaine, Jean; Lamarre, Daniel; Lemieux, Sébastien; Therrien, Marc (2014). A Functional Screen Reveals an Extensive Layer of Transcriptional and Splicing Control Underlying RAS/MAPK Signaling in Drosophila. \emph{PLOS Biology}. CC BY 4.0. \doi{10.1371/journal.pbio.1001809}
  \item Chao, Dai-Yin; Chen, Yi; Chen, Jiugeng; Shi, Shulin; Chen, Ziru; Wang, Chengcheng; Danku, John M.; Zhao, Fang-Jie; Salt, David E. (2014). Genome-wide Association Mapping Identifies a New Arsenate Reductase Enzyme Critical for Limiting Arsenic Accumulation in Plants. \emph{PLOS Biology}. CC BY 4.0. \doi{10.1371/journal.pbio.1002009}
  \item Sarkies, Peter; Selkirk, Murray E.; Jones, John T.; Blok, Vivian; Boothby, Thomas; Goldstein, Bob; Hanelt, Ben; Ardila-Garcia, Alex; Fast, Naomi M.; Schiffer, Phillip M.; Kraus, Christopher; Taylor, Mark J.; Koutsovoulos, Georgios; Blaxter, Mark L.; Miska, Eric A. (2015). Ancient and Novel Small RNA Pathways Compensate for the Loss of piRNAs in Multiple Independent Nematode Lineages. \emph{PLOS Biology}. CC BY 4.0. \doi{10.1371/journal.pbio.1002061}
  \item Tauste Campo, Adrià; Principe, Alessandro; Ley, Miguel; Rocamora, Rodrigo; Deco, Gustavo (2018). Degenerate time-dependent network dynamics anticipate seizures in human epileptic brain. \emph{PLOS Biology}. CC BY 4.0. \doi{10.1371/journal.pbio.2002580}
  \item Gilabert, Aude; Otto, Thomas D.; Rutledge, Gavin G.; Franzon, Blaise; Ollomo, Benjamin; Arnathau, Céline; Durand, Patrick; Moukodoum, Nancy D.; Okouga, Alain-Prince; Ngoubangoye, Barthélémy; Makanga, Boris; Boundenga, Larson; Paupy, Christophe; Renaud, François; Prugnolle, Franck; Rougeron, Virginie (2018). Plasmodium vivax-like genome sequences shed new insights into Plasmodium vivax biology and evolution. \emph{PLOS Biology}. CC BY 4.0. \doi{10.1371/journal.pbio.2006035}
  \item Chindapol, Nol; Kaandorp, Jaap A.; Cronemberger, Carolina; Mass, Tali; Genin, Amatzia (2013). Modelling Growth and Form of the Scleractinian Coral Pocillopora verrucosa and the Influence of Hydrodynamics. \emph{PLOS Computational Biology}. CC BY with no version stated. \doi{10.1371/journal.pcbi.1002849}
  \item Gerhard, Felipe; Kispersky, Tilman; Gutierrez, Gabrielle J.; Marder, Eve; Kramer, Mark; Eden, Uri (2013). Successful Reconstruction of a Physiological Circuit with Known Connectivity from Spiking Activity Alone. \emph{PLOS Computational Biology}. CC BY with no version stated. \doi{10.1371/journal.pcbi.1003138}
  \item Racle, Julien; Picard, Flora; Girbal, Laurence; Cocaign-Bousquet, Muriel; Hatzimanikatis, Vassily (2013). A Genome-Scale Integration and Analysis of Lactococcus lactis Translation Data. \emph{PLOS Computational Biology}. CC BY with no version stated. \doi{10.1371/journal.pcbi.1003240}
  \item Béhuret, Sébastien; Deleuze, Charlotte; Gomez, Leonel; Frégnac, Yves; Bal, Thierry (2013). Cortically-Controlled Population Stochastic Facilitation as a Plausible Substrate for Guiding Sensory Transfer across the Thalamic Gateway. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1003401}
  \item Cummins, Megan A.; Dalal, Pavan J.; Bugana, Marco; Severi, Stefano; Sobie, Eric A. (2014). Comprehensive Analyses of Ventricular Myocyte Models Identify Targets Exhibiting Favorable Rate Dependence. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1003543}
  \item Yamin, Dan; Gavious, Arieh; Solnik, Eyal; Davidovitch, Nadav; Balicer, Ran D.; Galvani, Alison P.; Pliskin, Joseph S. (2014). An Innovative Influenza Vaccination Policy: Targeting Last Season's Patients. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1003643}
  \item Devaine, Marie; Hollard, Guillaume; Daunizeau, Jean (2014). The Social Bayesian Brain: Does Mentalizing Make a Difference When We Learn? \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1003992}
  \item Banigan, Edward J.; Harris, Tajie H.; Christian, David A.; Hunter, Christopher A.; Liu, Andrea J. (2015). Heterogeneous CD8+ T Cell Migration in the Lymph Node in the Absence of Inflammation Revealed by Quantitative Migration Analysis. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1004058}
  \item Li, Ying; Li, Guang; Görling, Benjamin; Luy, Burkhard; Du, Jiulin; Yan, Jun (2015). Integrative Analysis of Circadian Transcriptome and Metabolic Network Reveals the Role of De Novo Purine Synthesis in Circadian Control of Cell Cycle. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1004086}
  \item Fernandez, Fernando R.; Malerba, Paola; White, John A. (2015). Non-linear Membrane Properties in Entorhinal Cortical Stellate Cells Reduce Modulation of Input-Output Responses by Voltage Fluctuations. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1004188}
  \item Dwivedi, Gaurav; Gran, Margaret A.; Bagchi, Pritha; Kemp, Melissa L. (2015). Dynamic Redox Regulation of IL-4 Signaling. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1004582}
  \item Ruffalo, Matthew; Koyutürk, Mehmet; Sharan, Roded (2015). Network-Based Integration of Disparate Omic Data To Identify "Silent Players" in Cancer. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1004595}
  \item Ralph, Duncan K.; Matsen, Frederick A. (2016). Consistency of VDJ Rearrangement and Substitution Parameters Enables Accurate B Cell Receptor Sequence Annotation. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1004409}
  \item Chay, Andrew; Zamparo, Ilaria; Koschinski, Andreas; Zaccolo, Manuela; Blackwell, Kim T. (2016). Control of βAR- and N-methyl-D-aspartate (NMDA) Receptor-Dependent cAMP Dynamics in Hippocampal Neurons. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1004735}
  \item Fricke, G. Matthew; Letendre, Kenneth A.; Moses, Melanie E.; Cannon, Judy L. (2016). Persistence and Adaptation in Immunity: T Cells Balance the Extent and Thoroughness of Search. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1004818}
  \item Thompson, Robin N.; Gilligan, Christopher A.; Cunniffe, Nik J. (2016). Detecting Presymptomatic Infection Is Necessary to Forecast Major Epidemics in the Earliest Stages of Infectious Disease Outbreaks. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1004836}
  \item Asti, Lorenzo; Uguzzoni, Guido; Marcatili, Paolo; Pagnani, Andrea (2016). Maximum-Entropy Models of Sequenced Immune Repertoires Predict Antigen-Antibody Affinity. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1004870}
  \item Buchin, Anatoly; Rieubland, Sarah; Häusser, Michael; Gutkin, Boris S.; Roth, Arnd (2016). Inverse Stochastic Resonance in Cerebellar Purkinje Cells. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1005000}
  \item Tamba, Cox Lwaka; Ni, Yuan-Li; Zhang, Yuan-Ming (2017). Iterative sure independence screening EM-Bayesian LASSO algorithm for multi-locus genome-wide association studies. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1005357}
  \item Zhao, Binwu; Cohen Stuart, Martien A.; Hall, Carol K. (2017). Navigating in foldonia: Using accelerated molecular dynamics to explore stability, unfolding and self-healing of the β-solenoid structure formed by a silk-like polypeptide. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1005446}
  \item Diamantis, Polydefkis; Unke, Oliver T.; Meuwly, Markus (2017). Migration of small ligands in globins: Xe diffusion in truncated hemoglobin N. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1005450}
  \item Lai, En-Yu; Chen, Yi-Hau; Wu, Kun-Pin (2017). A knowledge-based T2-statistic to perform pathway analysis for quantitative proteomic data. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1005601}
  \item Lopes, Marinho A.; Richardson, Mark P.; Abela, Eugenio; Rummel, Christian; Schindler, Kaspar; Goodfellow, Marc; Terry, John R. (2017). An optimal strategy for epilepsy surgery: Disruption of the rich-club? \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1005637}
  \item Balbi, Pietro; Massobrio, Paolo; Hellgren Kotaleski, Jeanette (2017). A single Markov-type kinetic model accounting for the macroscopic currents of all human voltage-gated sodium channel isoforms. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1005737}
  \item Holland, David O.; Johnson, Margaret E. (2018). Stoichiometric balance of protein copy numbers is measurable and functionally significant in a protein-protein interaction network for yeast endocytosis. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1006022}
  \item Irastorza-Azcarate, Ibai; Acemel, Rafael D.; Tena, Juan J.; Maeso, Ignacio; Gómez-Skarmeta, José Luis; Devos, Damien P. (2018). 4Cin: A computational pipeline for 3D genome modeling and virtual Hi-C analyses from 4C data. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1006030}
  \item Haney, Seth; Konen, Jessica; Marcus, Adam I.; Bazhenov, Maxim (2018). The complex ecosystem in non small cell lung cancer invasion. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1006131}
  \item Sweeney, Paul W.; d’Esposito, Angela; Walker-Samuel, Simon; Shipley, Rebecca J. (2019). Modelling the transport of fluid through heterogeneous, whole tumours in silico. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1006751}
  \item Komljenovic, Andrea; Li, Hao; Sorrentino, Vincenzo; Kutalik, Zoltán; Auwerx, Johan; Robinson-Rechavi, Marc (2019). Cross-species functional modules link proteostasis to human normal aging. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1007162}
  \item Read, David F.; Cook, Kate; Lu, Yang Y.; Le Roch, Karine G.; Noble, William Stafford (2019). Predicting gene expression in the human malaria parasite Plasmodium falciparum using histone modification, nucleosome positioning, and 3D localization features. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1007329}
  \item Heras, Francisco J. H.; Romero-Ferrero, Francisco; Hinz, Robert C.; de Polavieja, Gonzalo G. (2019). Deep attention networks reveal the rules of collective motion in zebrafish. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1007354}
  \item Seifert, Michael; Peitzsch, Claudia; Gorodetska, Ielizaveta; Börner, Caroline; Klink, Barbara; Dubrovska, Anna (2019). Network-based analysis of prostate cancer cell lines reveals novel marker gene candidates associated with radioresistance and patient relapse. \emph{PLOS Computational Biology}. CC BY 4.0. \doi{10.1371/journal.pcbi.1007460}
}
}
\references{
King, S. R. F., Pewsey, E., & Shailes, S. (2017). Plain-language summaries of
research: An inside guide to eLife digests. \emph{eLife}, 6, e25410.
\doi{10.7554/eLife.25410}

Goldsack, T., Zhang, Z., Lin, C., & Scarton, C. (2022). Making science simple:
Corpora for the lay summarisation of scientific literature. In
\emph{Proceedings of the 2022 Conference on Empirical Methods in Natural
Language Processing} (pp. 10589-10604). \doi{10.18653/v1/2022.emnlp-main.724}
}
\examples{
table(lay_summaries$journal, lay_summaries$kind)
}
\keyword{datasets}
