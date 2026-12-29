"""Syllabus topics of AS Economics 9708 and AS Business 9609, and the words that show which topic a question is on.
Each topic: (code, name, {pattern: weight}). The best total wins; ties go to the earlier topic."""
import re

ECON = [
 ('1.1', 'Scarcity, choice and opportunity cost', {r'opportunity cost': 5, r'scarc': 5, r'economic problem': 6, r'what to produce|how to produce|for whom': 5, r'unlimited wants|finite resources|limited resources': 4, r'\bchoice': 2}),
 ('1.2', 'Economic methodology', {r'normative|positive (statement|economic)': 9, r'ceteris paribus': 5, r'value judg': 7, r'social science': 8, r'very long run': 5, r'short run and (the )?long run|time period': 2}),
 ('1.3', 'Factors of production', {r'factors? of production': 5, r'division of labour|speciali[sz]ation (of|by) (labour|workers)|speciali[sz]e in (one|a) task': 7, r'entrepreneur': 6, r'human capital|physical capital': 6, r'reward': 3, r'\brent\b.*\bwages?\b|\bwages?\b.*\brent\b': 4, r'production line|\bcapital good': 2}),
 ('1.4', 'Resource allocation in different economic systems', {r'planned econom|market econom|mixed econom|command econom|economic system|free market': 6, r'transition|privati[sz]': 2, r'allocat\w+ (of )?resources': 2, r'state.owned': 2}),
 ('1.5', 'Production possibility curves', {r'production possibilit|\bppc': 9, r'consumer goods and capital goods|capital goods and consumer goods': 3}),
 ('1.6', 'Classification of goods and services', {r'public goods?\b': 7, r'\bmerit good': 6, r'demerit': 6, r'free goods?\b|private goods?\b': 6, r'non-?exclud|non-?rival|free rider': 8, r'imperfect information|information failure': 5}),
 ('2.1', 'Demand and supply curves', {r'effective demand': 8, r'shift\w* (in|of|to) (the )?(demand|supply)|movement along|move along': 5, r'demand curve|supply curve': 3, r'market demand|individual demand|market supply': 5, r'determin\w+ of (demand|supply)': 6, r'demand (for|schedule)|supply (of|schedule)': 1, r'(cause|lead to|result in).*(shift|increase in (demand|supply))': 2}),
 ('2.2', 'Price, income and cross elasticity of demand', {r'(price|income|cross)[- ]*elasticit\w* of demand': 8, r'\b(ped|yed|xed)\b': 9, r'inferior good|normal good|luxury': 3, r'price[- ](in)?elastic\b.*demand|demand.*price[- ](in)?elastic': 5, r'total (revenue|expenditure)': 3, r'unitary|income elastic': 4}),
 ('2.3', 'Price elasticity of supply', {r'elasticity of supply': 11, r'\bpes\b': 11, r'supply.*(perfectly |price )?(in)?elastic|(in)?elastic.*supply': 4, r'spare capacity|stocks|perishable': 2}),
 ('2.4', 'The interaction of demand and supply', {r'equilibrium (price|quantity)|market (is in )?(dis)?equilibrium|new equilibrium': 5, r'joint (demand|supply)|derived demand|complement|substitute': 4, r'rationing|signal|incentiv|price mechanism|functions? of price': 5, r'excess (demand|supply)|shortage|surplus of': 3, r'both the demand|demand and supply (curves )?(diagram|both)': 3}),
 ('2.5', 'Consumer and producer surplus', {r'consumer surplus|producer surplus': 11}),
 ('3.1', 'Reasons for government intervention in markets', {r'reasons? (for|why).*(government )?interven': 6, r'non-?provision|over-?consumption|under-?consumption|underconsum|overconsum': 5, r'market failure': 4, r'government interven': 3}),
 ('3.2', 'Methods and effects of government intervention', {r'indirect tax|specific tax|\bsubsid': 5, r'maximum price|minimum price|price (ceiling|floor|control)': 8, r'buffer stock': 10, r'incidence|burden of (the|a) tax': 6, r'direct provision|provision of information': 6, r'\btax (on|per)\b': 4, r'\bvat\b|sales tax|excise': 3}),
 ('3.3', 'Addressing income and wealth inequality', {r'gini': 10, r'inequalit': 6, r'redistribut|distribution of (income|wealth)': 6, r'minimum wage': 6, r'transfer payment': 5, r'inheritance|capital taxes|wealth tax': 5, r'income and wealth|flow concept|stock concept': 4}),
 ('4.1', 'National income statistics', {r'\bgni\b|\bnni\b|gross national income|net national income|net domestic product|\bndp\b': 8, r'basic prices|market prices': 6, r'national income statistics|measure\w* of national income': 6, r'gross domestic product|\bgdp\b': 2, r'depreciation of (fixed )?capital|capital consumption|net (property )?income from abroad': 6}),
 ('4.2', 'The circular flow of income', {r'circular flow': 11, r'injection|leakage|withdrawal': 7, r'closed economy|open economy': 4, r'households.*firms': 2}),
 ('4.3', 'Aggregate demand and aggregate supply', {r'aggregate demand|aggregate supply': 5, r'\bad\b|\bas\b curve|\bsras\b|\blras\b|\bad/as\b': 4, r'components? of (ad|aggregate)': 5, r'price level': 1}),
 ('4.4', 'Economic growth', {r'economic growth': 6, r'real gdp|nominal gdp|gdp per (head|capita)': 5, r'growth rate|rate of growth': 3, r'recession': 2}),
 ('4.5', 'Unemployment', {r'unemploy': 6, r'frictional|structural|cyclical|seasonal|technological unemp': 5, r'labour force|claimant': 4}),
 ('4.6', 'Price stability', {r'inflation': 5, r'deflation|disinflation|hyperinflation': 6, r'consumer price ind|\bcpi\b|price index': 6, r'cost.push|demand.pull': 6, r'menu cost|shoe.leather': 6, r'general price level|purchasing power': 3, r'\breal (income|wage|value|interest)': 3}),
 ('5.1', 'Government macroeconomic policy objectives', {r'macroeconomic (policy )?(objective|aim)': 7, r'policy objective|government objective': 4, r'policies? (to|could|would|is|are).*(achieve|reduce|increase)': 1}),
 ('5.2', 'Fiscal policy', {r'fiscal': 8, r'budget (deficit|surplus|balance)|government budget|balanced budget': 7, r'national debt': 8, r'government (spending|expenditure)': 3, r'progressive|regressive|proportional|marginal (rate of )?tax|average (rate of )?tax|direct tax|\bmrt\b|\bart\b': 5, r'income tax|corporation tax': 3, r'taxation': 2}),
 ('5.3', 'Monetary policy', {r'monetary policy': 9, r'money supply|quantitative easing': 6, r'interest rates?|rate of interest': 4, r'credit (regulation|control)|central bank': 5}),
 ('5.4', 'Supply-side policy', {r'supply.side': 10, r'productive capacity|productivity': 3, r'\btraining\b|infrastructure|deregulat|apprentice': 4}),
 ('6.1', 'The reasons for international trade', {r'comparative advantage|absolute advantage': 10, r'terms of trade': 10, r'free trade|trade liberali': 5, r'trading possibilit': 10, r'speciali[sz]e and trade|international speciali|international trade': 4}),
 ('6.2', 'Protectionism', {r'protectioni|protectionist': 9, r'tariff': 7, r'\bquota': 7, r'embargo|dumping|infant industr|export subsid|red tape|trade barrier|trade restriction|sunset': 8}),
 ('6.3', 'Current account of the balance of payments', {r'current account': 7, r'balance of payments': 5, r'balance of trade|trade in (goods|services)': 5, r'primary income|secondary income': 8, r'trade deficit|trade surplus': 4, r'visible|invisible': 4}),
 ('6.4', 'Exchange rates', {r'exchange rate': 8, r'appreciat': 6, r'depreciat': 5, r'foreign exchange|foreign currency|value of (the|its) (currency|dollar|peso|euro|rupee)': 5, r'floating': 6, r'\bcurrency\b': 3}),
 ('6.5', 'Policies to correct current account imbalances', {r'(policy|policies|measure|action|reduce|correct|improve|decrease|eliminate|remove).{0,90}(current account|balance of payments|trade deficit)': 9, r'(current account|balance of payments).{0,60}(policy|policies)': 7, r'expenditure.(switching|reducing|dampening)': 10}),
]

BIZ = [
 ('1.1', 'Enterprise', {r'entrepreneur|intrapreneur': 8, r'added value|adding value|add value': 8, r'factors? of production|opportunity cost|dynamic (nature|business environment)': 6, r'business plan': 7, r'enterprise\b(?! of)': 3, r'new business|start-?up|small businesses? fail|local, national': 3}),
 ('1.2', 'Business structure', {r'sole trader|partnership|limited compan|limited liability|unlimited liability|joint venture|co-?operative|franchis|social enterprise|public limited|private limited|triple bottom': 8, r'primary sector|secondary sector|tertiary|quaternary|private sector|public sector|privati[sz]|nationali[sz]': 7, r'incorporat|deed of partnership|legal structure|ownership': 5, r'economic sector': 6}),
 ('1.3', 'Size of business', {r'takeover|merger|integration|diversif|conglomerate|backward|forward vertical|horizontal': 7, r'(internal|external|organic|business|rapid) growth|growth of (a )?business': 7, r'size of (a |the )?business|market capitali[sz]ation|small business|family business|measur\w+ (the )?size': 7, r'strategic alliance': 7}),
 ('1.4', 'Business objectives', {r'objective': 5, r'\bsmart\b|mission statement|corporate social responsib|\bcsr\b|ethic|business strateg|tactic|profit maximi|profit satisfic|survival|aims\b': 7}),
 ('1.5', 'Stakeholders in a business', {r'stakeholder': 9, r'local community|accountab|conflict\w* (between|of).*(interest|objective)': 5, r'pressure group': 6}),
 ('2.1', 'Human resource management (HRM)', {r'human resource|\bhrm\b|workforce plan|labour turnover|recruit|selection|assessment cent|job (description|specification)|person specification|dismiss|redundan|\btraining\b|induction|employment contract|work-?life|equality|diversity|trade union|collective bargain|employee welfare|morale|curriculum vitae|\bcv\b|interview|off-the-job|on-the-job|multi-?skill': 7, r'\bemployees?\b|staff': 1}),
 ('2.2', 'Motivation', {r'motivat': 8, r'maslow|herzberg|mcclelland|vroom|taylor|\bmayo\b|hierarchy of needs|piece rate|\bbonus|commission|profit.shar|performance.related|fringe|empower|job (enrichment|rotation|enlargement|redesign)|team.?work|quality circle|salary|time.based|financial reward|human needs|share ownership|self-actuali': 8}),
 ('2.3', 'Management', {r'management style|leadership|leader\b|autocratic|democratic|laissez|paternalistic|mintzberg|fayol|mcgregor|theory [xy]|functions? of (a )?manage|role of (a |the )?manage|management theor|emotional intelligence|managers? and': 9}),
 ('3.1', 'The nature of marketing', {r'marketing objective|market (share|growth|size|segment|orientat)|segmentation|niche|mass market|product orientat|customer orientat|industrial market|consumer market|demand and supply|customer relationship|\bcrm\b|market leader|competitive advantage|relationship marketing': 7, r'\bdemand\b|\bsupply\b.*price': 2, r'competitor|competition': 2, r'role of marketing': 7}),
 ('3.2', 'Market research', {r'market research|primary research|secondary research|sampl(e|ing)|focus group|questionnaire|survey|qualitative|quantitative|reliab\w+ of (the )?data|market data': 9}),
 ('3.3', 'The marketing mix', {r'marketing mix|promotion|advert|packag|\bbrand|price skim|penetration pric|pricing|psychological|dynamic pric|competitive pric|price discriminat|product life cycle|life cycle|product (portfolio|different|development|decision)|boston|channel of distribution|distribution channel|digital (distribution|promotion|marketing)|unique selling|\busp\b|extension strateg|\bplace\b|public relation|sponsor|direct promotion|\b4ps?\b|e-commerce|social media|loyalty|elasticity': 7, r'\bprices?\b': 2, r'sales promotion|retailer|wholesal': 5, r'intangible|tangible': 4}),
 ('4.1', 'The nature of operations', {r'transformation(al)? process|job production|batch|flow production|mass customi[sz]|capital.intens|labour.intens|productivity|effective(ness)? and efficien|efficien\w+ and effective|operations management|production method|method of production|sustainab': 8, r'operations?\b|production process': 3, r'location|relocat|economies of scale|diseconom': 5, r'efficien': 2}),
 ('4.2', 'Inventory management', {r'inventor|\bjit\b|just.in.time|\bjic\b|just.in.case|buffer|lead time|re-?order|supply chain|stock (level|control)|suppliers?': 8}),
 ('4.3', 'Capacity utilisation and outsourcing', {r'capacity utili|outsourc|under-?utili|over-?utili|full capacity|spare capacity|excess capacity|maximum capacity|\bcapacity\b|subcontract': 9}),
 ('5.1', 'Business finance', {r'need for finance|working capital|revenue expenditure|capital expenditure|liquidity|administration|bankrupt|liquidat|business fail|cash and profit|profit and cash|short.term finance|long.term finance|insolv': 7, r'\bfinance\b': 2}),
 ('5.2', 'Sources of finance', {r'sources? of finance|overdraft|debt factor|\blease|leasing|hire purchase|trade credit|bank loan|\bloan\b|mortgage|debenture|share capital|issue (of )?shares|venture capital|micro-?finance|crowd|business angel|retained earnings|sale of (unwanted |non-current )?assets|sale and leaseback|grant|raise finance|internal finance|external finance|new issue|selling shares': 8, r'\bfinance\b': 3}),
 ('5.3', 'Forecasting and managing cash flows', {r'cash.?flow|net cash|closing balance|opening balance|cash (inflow|outflow|position|forecast)|debtor|creditor|trade receivable': 9}),
 ('5.4', 'Costs', {r'break.?even|margin of safety|contribution|fixed cost|variable cost|marginal cost|average cost|total cost|direct cost|indirect cost|overhead|cost (information|allocation)|full cost|absorption|special order|unit cost|costing|costs': 8, r'\bprofit\b.*\bcalculate|calculate.*\bprofit': 5}),
 ('5.5', 'Budgets', {r'budget': 9, r'varianc|incremental|zero budget|flexible budget': 9}),
]

def scores(topics, text):
    t = re.sub(r'\s+', ' ', text.lower())
    out = []
    for _, _, pats in topics:
        s = 0
        for p, w in pats.items():
            n = len(re.findall(p, t))
            if n: s += w * (1 + 0.35 * min(n - 1, 3))
        out.append(s)
    return out

def best(topics, text, fallback=''):
    s = scores(topics, text)
    if max(s) < 3 and fallback:
        f = scores(topics, fallback)
        s = [a * 2 + b * 0.5 for a, b in zip(s, f)]
    return (s.index(max(s)) + 1) if max(s) > 0 else 0

def in_order(topics, texts):
    """Multiple-choice papers follow the order of the syllabus, so a question's place helps to find its topic."""
    n, k = len(texts), len(topics)
    sc = [scores(topics, t) for t in texts]
    cost = [[0.0] * k for _ in range(n)]; back = [[0] * k for _ in range(n)]
    for i in range(n):
        for j in range(k):
            expect = (i + 0.5) / n * k
            here = sc[i][j] - 0.12 * abs(j - expect)
            if i == 0: cost[i][j] = here; continue
            b = max(range(k), key=lambda p: cost[i-1][p] - (1.6 * min(p - j, 6) if p > j else 0.12 * (j - p)))
            cost[i][j] = cost[i-1][b] - (1.6 * min(b - j, 6) if b > j else 0.12 * (j - b)) + here; back[i][j] = b
    j = max(range(k), key=lambda q: cost[n-1][q]); path = [j]
    for i in range(n - 1, 0, -1): j = back[i][j]; path.append(j)
    return [p + 1 for p in reversed(path)], sc
