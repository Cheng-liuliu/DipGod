/* English texts for the third batch of indicators, printed on /indicators/ by pipeline/build_pages.py. */
window.I18N_LONG = window.I18N_LONG || { zh: {}, en: {} };
window.I18N_DEEP = window.I18N_DEEP || { zh: {}, en: {} };

(function () {
  const add = {
    gdp_qoq: {
      d: "The quarterly growth rate of the US economy after inflation, stated as an annual rate.",
      def: "Real GDP growth is how fast the US economy expanded in the latest quarter after inflation, expressed as if that pace lasted a full year. It is the growth figure quoted in the news.",
      calc: "The Bureau of Economic Analysis adds up consumer spending, investment, government spending and net exports, removes inflation, and turns the change from the previous quarter into an annual rate.",
      read: "About 2% is the economy's long-run pace. Above 3% is strong. Two negative quarters in a row are often called a recession, although the official call also looks at jobs and income.",
      caveat: "The first estimate comes about four weeks after the quarter and is revised twice. Swings in inventories and trade can make one quarter look far better or worse than the economy feels."
    },
    gdpnow: {
      d: "The Atlanta Fed's running estimate of real GDP growth in the current quarter.",
      def: "GDPNow is the Atlanta Fed's running estimate of how fast the US economy is growing in the current quarter, updated as new data comes out.",
      calc: "A model takes each release, such as retail sales, housing starts and trade, and fills in the 13 parts that make up GDP. No one at the Fed adjusts the result by hand.",
      read: "Compare it with what economists expected. An estimate that keeps falling through the quarter is a warning about earnings and jobs. Below zero means the model sees the economy shrinking.",
      caveat: "Early in a quarter it rests on little data and can swing by several points. It becomes useful in the last month before the official figure."
    },
    u6rate: {
      d: "Unemployment including people who gave up looking and those stuck in part-time work.",
      def: "The U-6 rate is the widest official measure of unemployment. It counts the jobless, people who want work but have stopped looking, and those working part time because they cannot find full-time work.",
      calc: "It comes from the same monthly household survey as the headline rate, with a wider definition. It is always higher, usually by three to six points.",
      read: "Watch the direction. When U-6 rises faster than the headline rate, companies are cutting hours before they cut jobs, which is often an early sign of a weaker job market.",
      caveat: "The history starts in 1994, so it covers only a few recessions. People working part time by choice are not included."
    },
    savings_rate: {
      d: "The share of take-home income that Americans do not spend.",
      def: "The personal saving rate is the part of after-tax income that US households do not spend.",
      calc: "The Bureau of Economic Analysis subtracts spending from disposable income each month and shows the rest as a percentage of that income.",
      read: "A low rate means people are spending almost everything they earn, which supports company sales now but leaves little cushion. A jump means households have become careful, often because they fear for their jobs.",
      caveat: "It is a small difference between two very large numbers, so revisions can change it a lot. Stimulus payments pushed it to a record in 2020."
    },
    durable_yoy: {
      d: "New orders for goods built to last at least three years, compared with a year earlier.",
      def: "Durable goods orders are new orders for products meant to last at least three years, from washing machines to aircraft, compared with the same month a year earlier.",
      calc: "The Census Bureau asks manufacturers for their new orders each month. This chart shows the change from a year earlier.",
      read: "Companies and families buy big items when they feel secure, so orders tend to turn before the wider economy. Several negative months in a row point to weaker factory output ahead.",
      caveat: "A handful of aircraft orders can move the total by several points. Core capital goods orders leave aircraft out and give a steadier picture. The figures are not adjusted for inflation."
    },
    capacity_util: {
      d: "How much of what US industry could produce it is producing now.",
      def: "Capacity utilization shows how much of their full output US factories, mines and utilities are producing.",
      calc: "The Federal Reserve divides industrial output by its estimate of the highest output that could be kept up over time.",
      read: "Above 80% there is little slack, and companies tend to raise prices and invest in new plants. A steady fall means demand is weak and equipment stands idle.",
      caveat: "The average has drifted down for decades as services grew and factories moved abroad, so compare with recent years rather than the 1970s."
    },
    empire_mfg: {
      d: "The New York Fed's monthly survey of manufacturers. Above zero means growth.",
      def: "The Empire State Manufacturing Index is the New York Fed's monthly survey of factories in New York State. Above zero, more companies report better business than worse.",
      calc: "About 200 executives say whether conditions got better, worse or stayed the same. The index is the share reporting better minus the share reporting worse.",
      read: "It comes out in the middle of the same month, before almost any other factory data, so traders read it as an early hint of the national picture. Readings below −20 are rare outside downturns.",
      caveat: "It covers one state and a small group of companies, and single months jump around. An average of three months tells you more."
    },
    philly_mfg: {
      d: "The Philadelphia Fed's monthly survey of manufacturers, running since 1968.",
      def: "The Philadelphia Fed Manufacturing Index is a monthly survey of factories in eastern Pennsylvania, southern New Jersey and Delaware. Above zero, more companies see growth than decline.",
      calc: "Manufacturers report changes in overall activity, orders, shipments, jobs and prices. The index is the share reporting an increase minus the share reporting a decrease.",
      read: "With data since 1968 it has been through every modern recession. A drop below −20 has usually come with one. A return above zero has often marked the start of recovery.",
      caveat: "It is a regional survey, and mood can swing on headlines. Compare it with the New York survey before drawing a conclusion."
    },
    building_permits: {
      d: "New homes approved for construction, at an annual rate in thousands.",
      def: "Building permits count the new homes that US local authorities have approved, stated as a yearly pace in thousands.",
      calc: "The Census Bureau collects approvals from permit offices across the country each month and adjusts them for the season.",
      read: "A permit comes before the first shovel, so permits turn earlier than housing starts, jobs in construction and sales of furniture and appliances. Long slides have come before most recessions.",
      caveat: "Apartment buildings make single months jump. Not every permit gets built, above all when mortgage rates rise quickly."
    },
    new_home_sales: {
      d: "Newly built houses sold, at an annual rate in thousands.",
      def: "New home sales count the newly built single-family houses sold in the US, stated as a yearly pace in thousands.",
      calc: "The Census Bureau surveys builders each month. A sale counts when the contract is signed, not when the buyer moves in.",
      read: "Because the contract is what counts, this series reacts quickly to mortgage rates. It matters for homebuilder stocks and for everything people buy for a new house.",
      caveat: "The sample is small and the first figure is often revised a lot. New homes are only about a tenth to a fifth of all sales."
    },
    home_price_yoy: {
      d: "US house prices compared with a year earlier, from the government's FHFA index.",
      def: "This is how much US house prices changed over the past year, according to the Federal Housing Finance Agency.",
      calc: "The agency compares repeat sales of the same houses, using mortgages bought by Fannie Mae and Freddie Mac, so a shift toward larger homes does not distort the result.",
      read: "Home equity is the largest asset for many families, so rising prices support spending. Falling prices are rare. The long decline from 2007 to 2011 went with the worst financial crisis in decades.",
      caveat: "It is published about two months late. It leaves out cash purchases and very expensive homes, which often move first."
    },
    corp_profits_yoy: {
      d: "Profits of all US companies after tax, compared with a year earlier.",
      def: "This is how much the after-tax profits of all US companies, listed or not, grew over the past year.",
      calc: "The Bureau of Economic Analysis builds the figure from tax data and surveys as part of the GDP accounts, once a quarter.",
      read: "Share prices follow profits over the long run. Growth above 10% usually comes with strong markets. When profits start to shrink, companies cut hiring and investment, and a recession has often been close.",
      caveat: "It comes out about two months after the quarter ends and differs from the S&P 500's reported earnings, because it includes small and private companies."
    },
    food_cpi_yoy: {
      d: "Food prices in shops and restaurants, compared with a year earlier.",
      def: "Food inflation is how much US food prices, in supermarkets and restaurants, rose over the past year.",
      calc: "It is the food part of the Consumer Price Index, collected every month by the Bureau of Labor Statistics.",
      read: "People notice food prices more than any other. High food inflation hurts consumer confidence and leaves less for other spending. The Fed looks past it at first, since weather and energy cause much of it.",
      caveat: "Restaurant prices follow wages and move slowly, while supermarket prices can jump. One bad harvest or an animal disease can lift the total for months."
    },
    gas_price: {
      d: "The average US pump price for a gallon of regular gasoline, every week.",
      def: "This is the average price of a gallon of regular gasoline at US pumps, published every week.",
      calc: "The Energy Information Administration asks about a thousand filling stations for their price every Monday.",
      read: "Rising prices act like a tax on drivers and feed into inflation within weeks. A sharp fall leaves people more to spend and usually helps retail and travel stocks.",
      caveat: "Prices follow crude oil with a delay of one or two weeks, rise faster than they fall, and are normally higher in summer. State taxes make them differ widely across the country."
    },
    sofr: {
      d: "The rate for borrowing dollars overnight against US Treasuries.",
      def: "SOFR, the Secured Overnight Financing Rate, is what it costs to borrow dollars overnight with US Treasuries as security. It replaced LIBOR as the base for many loans and mortgages.",
      calc: "The New York Fed calculates it each morning from actual trades in the Treasury repo market, worth trillions of dollars a day.",
      read: "It normally stays close to the Fed's policy rate. A sudden jump above that range means cash is short somewhere in the system, as in September 2019, when the Fed had to step in.",
      caveat: "Small spikes at the end of a month or quarter are routine and fade within days. The history starts in 2018."
    },
    lending_standards: {
      d: "The share of banks making business loans harder to get, minus the share making them easier.",
      def: "This is the share of US banks that made it harder for large and mid-sized companies to get a loan, minus the share that made it easier.",
      calc: "The Federal Reserve asks senior loan officers at the main banks four times a year how their standards changed.",
      read: "When it rises above 20%, credit is drying up. Companies then invest and hire less over the following quarters. Peaks came around each recession since 1990.",
      caveat: "It shows the direction, not the level: a reading of zero after two years of tightening still means tight credit. It comes only once a quarter."
    },
    brent: {
      d: "The world's reference price for crude oil, in dollars a barrel.",
      def: "Brent is the reference price for most of the world's crude oil, named after a field in the North Sea.",
      calc: "This is the daily spot price in dollars per barrel, collected by the US Energy Information Administration.",
      read: "Higher oil prices lift energy stocks and squeeze airlines, transport and consumers. Fast rises have come before several recessions because they push up inflation at the same time.",
      caveat: "Supply decisions by OPEC, wars and shipping problems can move it more than the economy does. US crude, WTI, usually costs a few dollars less."
    },
    debt_gdp: {
      d: "Total US federal debt compared with the size of the economy.",
      def: "Federal debt to GDP compares everything the US government owes with what the economy produces in a year.",
      calc: "Total public debt, including what government funds hold, is divided by annual GDP each quarter.",
      read: "A rising ratio means more bonds to sell and more interest to pay, which can push long-term yields up and weigh on share prices. It passed 100% in 2013 on a lasting basis and jumped in 2020.",
      caveat: "There is no level at which trouble starts. Japan's ratio is far higher. The cost of the debt depends as much on interest rates as on its size."
    },
    cape: {
      d: "The S&P 500's price divided by its average inflation-adjusted earnings of the past ten years.",
      def: "The Shiller PE, or CAPE, compares the S&P 500's price with its average earnings over the past ten years, adjusted for inflation. It shows how expensive stocks are through a full business cycle.",
      calc: "Robert Shiller of Yale divides the monthly average price by ten years of inflation-adjusted earnings. The record goes back to 1881.",
      read: "The long-run average is about 17. Above 30 has been rare: 1929, the late 1990s and most of the years since 2017. High readings have gone with weak returns over the next ten years, low ones with strong returns.",
      caveat: "It says little about the next year. The market stayed above 30 for years at a time while prices kept rising. Changes in accounting and in the kinds of companies in the index also lift today's readings."
    },
    spx_pe: {
      d: "The S&P 500's price divided by its earnings over the past 12 months.",
      def: "The P/E ratio shows how many dollars investors pay for one dollar of the S&P 500's earnings over the past 12 months.",
      calc: "The monthly average price of the index is divided by reported earnings per share for the past four quarters, from Robert Shiller's data.",
      read: "The long-run average is about 16. Above 25 is expensive by history, below 12 is cheap. Low interest rates usually allow higher ratios.",
      caveat: "When earnings collapse in a recession the ratio shoots up although stocks are cheap: it passed 100 in 2009. In those times the Shiller PE is the better guide. Reported earnings arrive about a quarter late."
    },
    margin_debt: {
      d: "Money investors have borrowed from brokers against their shares.",
      def: "Margin debt is the money US investors have borrowed from their brokers, using their shares as security.",
      calc: "FINRA collects the balances from brokerage firms and publishes the total once a month, in billions of dollars.",
      read: "It grows when investors feel confident. Very fast growth has come near several market tops, including 2000, 2007 and 2021. When prices fall, brokers ask for cash and forced selling can deepen the drop.",
      caveat: "Most of the rise simply follows share prices, so a record is normal in a rising market. Watch how fast it changes. It is published about three weeks after the month ends."
    }
  };
  Object.keys(add).forEach((id) => {
    const x = add[id];
    window.I18N_LONG.en[id] = { d: x.d, r: x.read };
    window.I18N_DEEP.en[id] = { def: x.def, calc: x.calc, read: x.read, caveat: x.caveat };
  });
})();
