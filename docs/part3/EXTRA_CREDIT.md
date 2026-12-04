# Extra Credit - Quality Review and Ethical Considerations

CS 3365 Fall 2026, extra credit for the final project. Team: Sebastian Lopez and Diego Bonilla. December 3, 2026.

## Introduction

In this section we act as consultants for the three other projects in the class: the Restaurant App, the Pharmacy App (Pharmafind) and the Finance App. During the in-class peer consulting rotation we visited each team, went through the four prompts with them, and took notes on the risks we saw and the suggestions we gave. This section is based on those notes.

For each project we include two parts:

- **Quality review:** prompts 3 and 4 (reviews and inspections, and testing strategy), plus anything we noticed from a code quality point of view. This is based on Chapter 24 (quality management) and Chapter 8 (software testing) of Sommerville.
- **Ethical considerations and societal implications:** prompts 1 and 2 (data and privacy, and harm and fairness). This is based on Chapter 1 (the ACM/IEEE-CS Software Engineering Code of Ethics), Chapter 13 (security engineering) and Chapters 3 and 10.

For every consideration we explain what we found, and then give action items that say what the team should change, why it matters, and how they could do it. We tried to keep every suggestion specific to each project and not generic.

## 1. Restaurant App

The Restaurant App lets customers place food orders and follow them until they pick them up. Most personal information and the payment happen outside the app, and the database mainly keeps order details, the order number and the order status (the "whereabouts" of the order). Because the app stores so little, the biggest issues we found were not about leaked data but about how the ordering flow can be abused and how the private link is designed.

**Consultation summary**

| Prompt | Risk or consideration identified | Concrete suggestion for the team |
| --- | --- | --- |
| 1. Data and privacy | Very little personal data is stored, but order details and status still say things about a customer. The app doesn't verify who places an order. | Write data minimization down as a requirement, delete order details after a set time, show a short privacy notice, and limit order history to admins. |
| 2. Harm and fairness | Fake orders, orders from far away, and orders nobody picks up cost the restaurant food, time and money. | Require in-app payment for orders made outside the restaurant, handle unpaid orders, rate limit new orders, and test with screen readers. |
| 3. Reviews and inspections | The private link is the most critical part, then the queries and schemas. | Inspect the link first (random token, expiration, server check), then queries and schemas, with defined roles, a checklist and issue tracking. |
| 4. Testing strategy | Tests are checked against requirements and misuse cases are planned. AI-written tests could be weak. | Keep a traceability table, write misuse case tests for fake orders and link guessing, and break the code on purpose to check AI tests. |

### 1.1 Quality review

#### Prompt 3: Reviews and inspections

**What we found.** When we asked the team what should be inspected first, we agreed that the **private link** is the most important part, followed by the **design of the queries and database schemas**. The private link is what gives access to an order, so if it is predictable or never expires, anyone could see or mess with someone else's order. The queries and schemas are next because the whole app depends on order data being stored and updated correctly. During the session we also listed four things to check: the link, the schema, accuracy of the data, and whether everything matches the requirements.

**Code quality observations.** Since the link logic and the database queries are small but critical pieces, a bug there affects every order. We suggested reviewing the code module by module instead of all at once, so each review stays focused and short. Sommerville says review meetings should be about 2 hours at most, and splitting by module makes that realistic.

**Action items:**

1. **Inspect the private link module first.**
   - *What:* Do a line-by-line program inspection of the code that creates and validates the private link.
   - *Why:* It is the only thing protecting an order, so it has the highest impact if it fails.
   - *How:* Check that the link uses a long random token (not the order number or an ID that counts up), that it expires when the order is picked up or cancelled, and that the server checks the token on every request.
2. **Inspect the queries and schemas second.**
   - *What:* Review the database schema and every query that creates, updates or reads an order.
   - *Why:* A wrong query can show the wrong status, lose an order, or mix two orders.
   - *How:* Use parameterized queries only, check that order status can only move in a valid order (received, preparing, ready, picked up), and check for missing constraints like unique order numbers.
3. **Set up a small review team with clear roles.**
   - *What:* Use the roles from Chapter 24: the code author, one or two inspectors, a scribe who writes down every issue, and a moderator who runs the meeting.
   - *Why:* Having someone who did not write the code look at it catches problems the author can't see.
   - *How:* Ideally one inspector is a teammate who worked on a different part (like the front end) and one person thinks from the restaurant's side, to check the flow against what a real restaurant needs.
4. **Use a checklist made for this app.**
   - *What:* Turn the four points from our session into a written checklist and add the fault classes from Figure 24.8 of the book.
   - *Why:* A checklist keeps the review focused and makes sure the same things are checked every time.
   - *How:* Example items: Is the link token random and long enough? Does it expire? Are all queries parameterized? Can an order status jump to an invalid state? Is every requirement covered by some part of the code? Are all error cases handled (order not found, link expired, restaurant closed)?
5. **Make sure findings actually get fixed.**
   - *What:* Track every finding until it is closed.
   - *Why:* A review is useless if the issues are written down and then forgotten.
   - *How:* Create an issue in their repository for each finding, assign an owner, and have the moderator do a follow-up check before the next sprint ends, which is the post-review step in Chapter 24.

#### Prompt 4: Testing strategy

**What we found.** The team told us they will test against the requirements and that they will also use **misuse cases**. We think this is a good plan, because misuse cases (Chapter 13) fit this app really well: the main risks we found are people abusing the ordering flow, not normal bugs.

**Action items:**

1. **Link every requirement to at least one test.**
   - *What:* Make a simple traceability table: requirement, test case, result.
   - *Why:* This proves the tests are really derived from the requirements and shows which requirements have no test yet.
   - *How:* Go through each requirement and user story and write at least one test for the normal case and one for an error case.
2. **Write misuse case tests for the problems we found.**
   - *What:* Turn the risks from prompt 2 into test cases.
   - *Why:* These are the situations most likely to hurt the restaurant.
   - *How:* Examples: one user creates 30 orders in one minute; someone changes a few characters in a private link to try to open another order; someone tries to use a link after the order was picked up; an order is placed from far away and never picked up.
3. **Check the tests written by an AI assistant.**
   - *What:* Do not accept AI-generated tests without reviewing them.
   - *Why:* AI tests can look fine but test nothing useful, for example tests that always pass or that only check the happy path.
   - *How:* Make sure each AI test is tied to a requirement in the traceability table, read the assertions to see they check the actual result, and try breaking the code on purpose (for example, remove the link expiration check) to see if any test fails. If no test fails, the tests are too weak.

### 1.2 Ethical considerations and societal implications

#### Prompt 1: Data and privacy

**What we found.** The app collects almost no personal data. Personal information and payment happen outside the app, and the database stores the order details, the order number and the order status. This is a good decision because it lowers the damage if there is ever a leak. Still, the order details and status can say things about a person (what they eat, when they order, when they will be at the restaurant), so they should be handled carefully. We also noticed that the app does not verify who placed an order, which connects to the problems in prompt 2.

The ACM/IEEE-CS principles at stake here are **PUBLIC** (act in the interest of the people using it) and **PRODUCT** (meet high professional standards), since keeping data small and protected is part of building a responsible product.

**Action items:**

1. **Keep collecting as little as possible and write it down as a rule.**
   - *What:* Add a requirement that the app only stores what it needs to complete an order.
   - *Why:* Right now this is true, but if it's not written down, new features could start collecting more without anyone noticing.
   - *How:* Add a non-functional requirement like "The system shall not store customer payment or identity data" and check it during reviews.
2. **Decide now how long order data is kept.**
   - *What:* Set a retention rule for order details and status.
   - *Why:* There's no reason to keep a customer's order history forever, and old data is only a risk.
   - *How:* Delete or anonymize order details a set time after pickup (for example 30 days), keeping only totals the restaurant needs for its own reports.
3. **Be clear with customers about what is stored.**
   - *What:* Show a short notice when the customer places an order.
   - *Why:* People should know what happens with their information, even if it's small.
   - *How:* One or two lines at checkout, like "We only save your order and its status to prepare it. Order details are deleted after 30 days."
4. **Limit who can see order data inside the restaurant.**
   - *What:* Only staff who need the orders should see them.
   - *Why:* Even small data can be misused by someone inside.
   - *How:* Separate kitchen and admin views so that only admins can see the full order history.

#### Prompt 2: Harm and fairness

**What we found.** The main harm we found is to the **restaurant itself**. Since the app does not confirm who places an order and payment happens outside, someone could create a bunch of fake orders, or order from far away and never show up. The restaurant would cook food, waste ingredients and time, and not get paid. This affects small restaurants the most, since they can't absorb those losses. On the user side, the team follows accessibility design guidelines and relies on the accessibility features phones already have, which is a good start.

This connects to the **CLIENT AND EMPLOYER** principle, because the software should protect the interests of the restaurant that uses it, and to **PUBLIC**, since customers with disabilities should be able to order too.

**Action items:**

1. **Require in-app payment for orders made from outside the restaurant.** (This was our main suggestion in class.)
   - *What:* If the customer is not at the restaurant, they must pay in the app before the kitchen starts the order.
   - *Why:* It stops fake or abandoned orders from costing the restaurant money.
   - *How:* Add a requirement that remote orders are only sent to the kitchen once payment is confirmed. In-person orders can still pay at the counter.
2. **Plan for orders that never get paid.**
   - *What:* Add rules for what happens with orders that are not picked up.
   - *Why:* The team has to accept that some orders won't be paid and design for it.
   - *How:* Let the restaurant mark an order as "not picked up" after a time limit, and keep a count per phone number or account so repeated no-shows can be blocked.
3. **Limit how many orders can be placed in a short time.**
   - *What:* Add a rate limit on new orders.
   - *Why:* This blocks someone from flooding the restaurant with fake orders.
   - *How:* For example, a maximum of 3 active orders per customer, and a confirmation step if more are placed in a few minutes.
4. **Test accessibility for real instead of only relying on the phone.**
   - *What:* Test the app with a screen reader and with large text turned on.
   - *Why:* Phone accessibility features only work if the app is built to support them (labels on buttons, good contrast, no text inside images).
   - *How:* Run the main ordering flow with TalkBack or VoiceOver and fix anything that can't be read or reached, and add Spanish and English options since the app will be used in Costa Rica.

**Proposed requirements:**

- *REQ-R1:* The system shall only send an order placed from outside the restaurant to the kitchen after the payment has been confirmed in the app.
- *REQ-R2:* The system shall not allow a customer to have more than 3 active orders at the same time.

## 2. Pharmacy App (Pharmafind)

Pharmafind lets users search for pharmacies and check if they have a product in stock. To do that, it stores pharmacy data (license, location and inventory), information about the pharmacy owners, and uses the user's current location. This project deals with health, so mistakes here can affect whether someone gets their medicine. That makes both quality and ethics more serious than in a normal search app.

**Consultation summary**

| Prompt | Risk or consideration identified | Concrete suggestion for the team |
| --- | --- | --- |
| 1. Data and privacy | Owner license and ID can be used for fraud. User location and searches can reveal health information. Showing every pharmacy's full inventory and location to anyone is risky. | Define permission sets per persona (user, owner, admin), show availability instead of full inventory, protect and verify licenses, don't save location, and don't link searches to users. |
| 2. Harm and fairness | Stale stock sends sick people to pharmacies without their medicine. False wheelchair access claims hurt people with disabilities. | Update stock every day and show the last update date, verify accessibility info with user reports, and design for older users and slow connections. |
| 3. Reviews and inspections | Adapters to external systems can leak data. The Layer 3 back-end models control who sees what. | Inspect adapters first, then back-end models and data, with a cybersecurity and a healthcare specialist, a user story checklist, red teaming and tracked fixes. |
| 4. Testing strategy | Tests come from requirements. Multiple AIs are used to check AI tests, but they can share the same blind spots. | Keep a traceability table, test stale stock and permissions per persona, and add a human review of every AI test. |

### 2.1 Quality review

#### Prompt 3: Reviews and inspections

**What we found.** We agreed with the team that the first thing to inspect should be the **adapters**, which are the connections to external systems, to make sure no data is leaking through them. After that, the **external systems modules and the Layer 3 back-end code models**, and finally the pharmacy data itself. For the checklist, the idea was to use the **user stories** to check every possible situation. For methods, we talked about a **static review focused on cybersecurity** and **red teaming**, and about having a **cybersecurity specialist and a healthcare specialist** on the review team.

**Code quality observations.** The adapters are where their code talks to systems they don't control, so they are the place where bad data can come in and private data can go out. If each adapter handles errors and data formats in its own way, bugs will be hard to find. We think the adapters should follow one common interface so they can be reviewed and tested the same way.

**Action items:**

1. **Inspect the adapters first.**
   - *What:* Do a line-by-line program inspection of every adapter that connects to an external system.
   - *Why:* This is where data enters and leaves the app, so a mistake here can leak owner or user data or bring in wrong stock data.
   - *How:* Check what fields each adapter sends out (only the ones needed), how it handles a timeout or an error from the external system, and that no keys, passwords or tokens are written in the code or printed in logs.
2. **Then inspect the Layer 3 back-end models and the pharmacy data.**
   - *What:* Review the back-end models that store pharmacies, owners and inventory.
   - *Why:* These models decide who can see what, so they connect directly to the privacy risks in prompt 1.
   - *How:* Check that the owner's license number and ID are never returned in public search results, and that every model has a "last updated" field for stock.
3. **Build the review team around the two specialists we suggested.**
   - *What:* Code author, a moderator, a scribe, a cybersecurity specialist and a healthcare specialist.
   - *Why:* The cybersecurity person looks for leaks and fraud, and the healthcare person checks that the app makes sense for real patients and pharmacies (for example, that prescription medicine is not handled like a normal product). A normal developer could miss both.
   - *How:* If they can't get real specialists, one teammate can take each role and prepare by reading Chapter 13 and the pharmacy requirements before the meeting.
4. **Use a checklist based on the user stories.**
   - *What:* For every user story, write down the normal case and the problem cases.
   - *Why:* This makes sure they check "all of the possible situations", like we discussed, and not just the happy path.
   - *How:* Example items: What happens if the pharmacy's stock data is old? What does a normal user see vs a pharmacy owner vs an admin? Is the user's location stored anywhere? Can a fake owner register with a stolen license number? Plus the exception management checks from Figure 24.8 for every adapter.
5. **Add red teaming after the static review.**
   - *What:* Have someone try to attack the app on purpose.
   - *Why:* A static review finds problems in the code, but red teaming finds problems in how the parts work together.
   - *How:* Try to register as an owner with someone else's license, try to see other users' locations, and try to get the full inventory of every pharmacy in one request.
6. **Track findings until they are fixed.**
   - *What:* Each finding gets an issue, an owner and a deadline.
   - *Why:* Security findings especially can't be left open.
   - *How:* Mark security findings as high priority, and have the moderator check them before release as a follow-up check (Chapter 24).

#### Prompt 4: Testing strategy

**What we found.** The team derives their tests from the requirements, and to check tests written by AI, they plan to use several different AIs to cross-check them.

Using more than one AI is a good idea, but we pointed out that two AIs can make the same mistake, since they learned from similar data. A person still has to look at the tests and compare them with the requirements.

**Action items:**

1. **Keep a traceability table between requirements and tests.**
   - *What:* A table that links each requirement and user story to the tests that cover it.
   - *Why:* This is the proof that the tests come from the requirements, and it shows gaps right away.
   - *How:* One row per requirement, with test IDs and the last result.
2. **Add tests for stale stock and wrong pharmacy info.**
   - *What:* Test what the app shows when stock data is old or when the pharmacy info is not correct.
   - *Why:* These are the situations that can actually hurt a patient (see prompt 2).
   - *How:* Examples: stock last updated 3 days ago should show a warning; an external system that does not respond should not leave old data shown as "in stock".
3. **Test permissions by persona.**
   - *What:* Write tests for each persona (normal user, pharmacy owner, admin).
   - *Why:* This proves that the permission sets we suggested in prompt 1 actually work.
   - *How:* A normal user should never get an owner's license number or ID, and an owner should only be able to edit their own pharmacy.
4. **Have a person review AI tests, not just other AIs.**
   - *What:* Use multiple AIs like they planned, but add a human step.
   - *Why:* AI tests can look good but have weak assertions or only test the easy cases.
   - *How:* For each AI test, a teammate checks which requirement it covers and that the assertion checks the real result. Then they break something on purpose (like removing the permission check) and make sure at least one test fails.

### 2.2 Ethical considerations and societal implications

#### Prompt 1: Data and privacy

**What we found.** Pharmafind handles more sensitive data than it looks like at first:

- **Pharmacy owner data**, like the license number and owner ID. If this leaks, someone could use it to commit fraud, for example registering a fake pharmacy or pretending to be the owner.
- **The user's current location**, which shows where a person is and, over time, where they live and move.
- **What users search for.** Even though it's "only search", searching for a medicine can reveal a person's health condition. A list of someone's searches is basically health information.
- **Full inventory and locations of all pharmacies.** In class we told the team that showing every pharmacy's full inventory and location to anyone could be risky. For example, it could show where expensive or controlled medicine is kept, which could make those pharmacies a target.

The principles at stake are **PUBLIC** (the health and safety of users comes first) and **CLIENT AND EMPLOYER** (the pharmacies trust the app with their business data). Our main suggestion was to take this exposure into account and to define the **permission set of each persona** (normal user, pharmacy owner, administrator) so each one only sees what they need.

**Action items:**

1. **Define permission sets for each persona.** (Our main suggestion in class.)
   - *What:* Write down exactly what each persona can see and do.
   - *Why:* Right now the risk is that everyone sees everything. Role-based access limits the damage if an account is abused.
   - *How:* Normal user: pharmacy name, location, and whether a product is available. Pharmacy owner: can edit only their own pharmacy and inventory. Administrator: can verify owners and see licenses. Add these as requirements and enforce them in the back end, not only in the interface.
2. **Don't show the full inventory to everyone.**
   - *What:* Show availability, not exact quantities, and only for the product the user searched.
   - *Why:* This lowers the risk we talked about in class, where someone could map out which pharmacies have the most valuable products.
   - *How:* Show "available" or "not available" instead of exact numbers, and block requests that try to download the whole inventory at once.
3. **Protect the owner's license and ID.**
   - *What:* Treat them as confidential data.
   - *Why:* This is the main fraud risk we found.
   - *How:* Encrypt them in the database, only show them to admins, and verify each license against the official pharmacy registry before a pharmacy goes live in the app.
4. **Use location only while searching.**
   - *What:* Ask permission for location and don't save it.
   - *Why:* There's no need to keep a history of where users have been.
   - *How:* Use the location to sort results and then throw it away, and let users type an area by hand if they don't want to share their location.
5. **Don't link searches to users.**
   - *What:* Decide now on retention for search data.
   - *Why:* Search history can reveal health conditions.
   - *How:* Don't store searches with the user's account. If they need statistics, store only totals (like "product X was searched 200 times this week") with no user attached.

#### Prompt 2: Harm and fairness

**What we found.** The main harm comes from **wrong information**:

- **Stale stock data.** If the stock is not updated, the app can say a pharmacy has a medicine when it doesn't. A person could travel to the pharmacy and not get their medicine, which is worse for people who are sick, elderly, live far away or depend on public transportation.
- **False accessibility info.** A pharmacy could say it has wheelchair access when it doesn't. A person in a wheelchair would go there and not be able to get in.

These situations hurt people who already have a harder time getting their medicine. This connects to **PUBLIC** and **PRODUCT**, since the app has to give correct information when people's health depends on it.

**Action items:**

1. **Update stock every day and show when it was updated.** (Our suggestion in class.)
   - *What:* Make daily stock updates a requirement and show a "last updated" date next to each result.
   - *Why:* Users can decide if they trust the data before going to the pharmacy.
   - *How:* Sync through the adapters at least once a day. If a pharmacy hasn't updated in more than a day, show a warning and suggest calling first, with a button to call the pharmacy.
2. **Verify accessibility information.**
   - *What:* Don't just trust what the pharmacy says.
   - *Why:* False info here directly harms people with disabilities.
   - *How:* Let users report wrong accessibility info, mark it as "reported by the pharmacy" vs "confirmed", and have the admin review pharmacies that get reports.
3. **Make the app usable for older users and slow connections.**
   - *What:* Design for the people who use pharmacies the most.
   - *Why:* Many people who need medicine often are older, and not everyone has a good phone or data plan.
   - *How:* Big text and simple screens, support for screen readers, and a light version of the search that works with a weak connection.

**Proposed requirements:**

- *REQ-P1:* The system shall show the date and time of the last stock update next to every search result, and shall show a warning when the stock has not been updated in more than 24 hours.
- *REQ-P2:* The system shall let users report incorrect accessibility information, and shall label accessibility information as "reported by the pharmacy" until an administrator confirms it.

## 3. Finance App

The Finance App helps users manage their money. Users import their bank statements as CSV files, and the app keeps a record of all their transactions, where they buy, their investments and how they manage their money. Right now it only supports CSV files from **BAC** and **Banco Nacional**. Out of the three projects, this one handles the most sensitive personal data, and its biggest technical weak point is the CSV import.

**Consultation summary**

| Prompt | Risk or consideration identified | Concrete suggestion for the team |
| --- | --- | --- |
| 1. Data and privacy | Transactions, investments and spending data can reveal income, patterns, location and habits, which could make a user a target. | Encrypt data at rest and in transit, mask account numbers, collect only what features need, ask for consent, allow data deletion, and limit access to the owner of the data. |
| 2. Harm and fairness | Only BAC and Banco Nacional are supported, so users of other banks get errors and a template change can break the app. | Support other banks and templates, show a clear message when a file isn't recognized, handle colones and dollars correctly, and support Spanish and English. |
| 3. Reviews and inspections | The CSV import is tied to two bank templates, and the API and database classes hold the most sensitive data. | Inspect the CSV import first, then database and API classes, compare specs and diagrams with the code, and track every finding. |
| 4. Testing strategy | Tests come from requirements and CSV tests exist. AI tests could pass without really checking anything. | Keep a traceability table, build a set of sample CSV files, use partition and boundary testing for amounts, and review every AI test. |

### 3.1 Quality review

#### Prompt 3: Reviews and inspections

**What we found.** With the team we went over what should be reviewed: the **specifications**, the **architecture diagrams**, the **tests**, and the **classes and components in the code**. Inside the code, the parts that should go first are the ones with **API connections and databases**, because that's where the financial data is read, stored and sent.

**Code quality observations.** From what the team told us, the CSV import is built around the exact templates of BAC and Banco Nacional. If a user uploads a file from another bank, or if one of these banks changes its template, the app throws errors. That tells us the parsing logic is tightly tied to those two formats. In code quality terms, this is fragile: one small change from a bank can break the main feature of the app. We think this module needs to be the first thing inspected and probably redesigned.

**Action items:**

1. **Inspect the CSV import module first, before the rest of the code.**
   - *What:* Do a line-by-line program inspection of the code that reads and parses the bank CSV files.
   - *Why:* It's where all the data enters the app, and it's the part we already know breaks with other banks or changed templates.
   - *How:* Check what happens with a missing column, columns in a different order, an empty file, extra rows at the top or bottom, different date formats, and amounts with commas or periods.
2. **Then inspect the database and API connection classes.**
   - *What:* Review the classes that save transactions and the ones that connect to outside services.
   - *Why:* These hold and move the most sensitive data in the app.
   - *How:* Check that queries are parameterized, money is stored as a decimal type and not a float (floats cause rounding errors), and that no account numbers or amounts are printed in logs.
3. **Review the specifications and architecture diagrams against the code.**
   - *What:* Compare what the documents say with what the code actually does.
   - *Why:* Sommerville points out that inspections can check models and documents, not only code, and it's common for diagrams to get out of date.
   - *How:* For each component in the architecture diagram, find the class that implements it, and for each requirement in the specification, find the code and test that cover it.
4. **Set up the review team and the checklist.**
   - *What:* Code author, a moderator, a scribe, and one inspector focused on security.
   - *Why:* With financial data, someone has to be looking specifically for leaks while others look for logic errors.
   - *How:* Use a checklist with the fault classes from Figure 24.8, plus items for this app: Is the file validated before it's processed? Are all money values decimals? Is every currency labeled? Is any sensitive data in logs? Is every error shown to the user in a clear way?
5. **Follow up on the findings.**
   - *What:* Every finding becomes an issue with an owner.
   - *Why:* So the fixes actually happen before the final delivery.
   - *How:* The moderator checks that each issue is closed and that the module is reviewed again if the fix was big (like redesigning the CSV import).

#### Prompt 4: Testing strategy

**What we found.** The team derives tests from the requirements. They also have tests to make sure the CSV is read correctly, which is important because if a bank changes its template, errors appear. For tests written by AI, their plan is to tell the AI agent to derive extra tests from the requirements, covering things that could go wrong and common cases.

We liked that they are already asking the AI for edge cases, but the AI tests still need to be checked by a person.

**Action items:**

1. **Keep a traceability table.**
   - *What:* Link each requirement to its tests.
   - *Why:* It's the proof that the tests are derived from the requirements and shows what's missing.
   - *How:* One row per requirement, with the test IDs and their result.
2. **Build a set of sample CSV files to test with.**
   - *What:* A folder of real-looking (but fake) CSV files for testing.
   - *Why:* The CSV import is the most fragile part, so it needs the most tests.
   - *How:* Include a correct file from each supported bank, a file with a changed template (renamed or reordered columns), a file from an unsupported bank, an empty file, a file with corrupted rows, and files with amounts in colones and in dollars.
3. **Use partition and boundary testing for amounts.**
   - *What:* Test groups of values, not random ones (Chapter 8).
   - *Why:* Money bugs usually happen at the edges.
   - *How:* Test zero, negative amounts (refunds), very large amounts, amounts with decimals, and the same amount in both currencies.
4. **Check the quality of the AI-generated tests.**
   - *What:* Review every test the AI agent writes before adding it.
   - *Why:* An AI can write tests that always pass or that don't really check the result, which gives a false feeling of safety.
   - *How:* Make sure each AI test is linked to a requirement in the traceability table, read the assertions to see they compare real values, and break the code on purpose (for example, make the parser skip the last row) to confirm that at least one test fails.

### 3.2 Ethical considerations and societal implications

#### Prompt 1: Data and privacy

**What we found.** This app collects a lot of sensitive data: records of all transactions, where people buy, their investments and how they manage their money. If this data leaks, it shows:

- How much a person earns and how much they spend.
- Their spending **patterns**, like where they go and when.
- Their **location** and **personal habits**.

With this information, a user could become a **target** for robbery, scams or identity theft. For example, someone who knows a person goes to the same place every Friday and has a lot of money could plan a crime around that. The people harmed would be the users, and also their families.

The principles at stake are **PUBLIC** (protecting the users' safety comes before everything) and **PRODUCT** (financial software has to meet a very high standard). It also connects to Chapter 13, since this data is exactly what attackers look for.

**Action items:**

1. **Encrypt the data and mask account numbers.** (Our suggestion in class.)
   - *What:* Encrypt transaction and investment data both when it's stored (at rest) and when it's sent (in transit), and mask account numbers in the interface.
   - *Why:* If someone gets the database or intercepts traffic, the data is useless to them. Masking stops people from seeing the full account number if they look at the user's screen.
   - *How:* Use HTTPS for everything, turn on encryption in the database, and only show the last 4 digits of account numbers (like \*\*\*\* 4521).
2. **Collect only what the features need.** (Our suggestion in class.)
   - *What:* Go through every field the app stores and remove the ones no feature uses.
   - *Why:* Data that isn't stored can't leak. For example, if location isn't required for any feature, it shouldn't be stored.
   - *How:* Make a list of every field, write next to it which feature uses it, and delete the fields that have no use. When importing the CSV, skip columns the app doesn't need.
3. **Ask for consent and let users delete their data.**
   - *What:* Explain what the app saves before the first import and give a way to delete it.
   - *Why:* It's the user's financial information, so they should decide what happens to it.
   - *How:* A short screen before the first import that explains what's saved, and a "delete my data" option in settings that removes imported statements and the account.
4. **Limit access by role.**
   - *What:* Only the user can see their own transactions.
   - *Why:* Even developers or admins shouldn't be able to browse users' finances.
   - *How:* Check on the back end that every request only returns data that belongs to the logged-in user, and keep a log of any admin access.

#### Prompt 2: Harm and fairness

**What we found.** The app only works with **BAC and Banco Nacional** for now. If someone uses another bank, or if one of these banks changes its CSV template, the app gives an error. This means:

- People who bank somewhere else can't use the app at all. Often these are people using smaller banks or cooperatives, so the app ends up leaving out part of the population.
- Even users of the two supported banks could suddenly lose access the day their bank changes its file format.
- If the file is read wrong without an error, the user could make money decisions based on wrong numbers, which could hurt them financially.

This connects to **PUBLIC** (the app should be fair to everyone it's meant for) and **PRODUCT** (it should work reliably). Our main suggestion in class was to allow other banks and their templates.

**Action items:**

1. **Support other banks and their templates.** (Our main suggestion in class.)
   - *What:* Make it possible to add new banks and new template versions without rewriting the importer.
   - *Why:* Right now users of other banks are left out, and any change from BAC or Banco Nacional breaks the app.
   - *How:* Make one small parser (adapter) per bank, all following the same interface, so adding a bank is just adding a new module. Save the template definitions in a config file instead of hard-coding them, so a template change only needs a config update.
2. **Show a clear message when a file isn't recognized.** (Our suggestion in class.)
   - *What:* Instead of failing silently or crashing, tell the user what happened.
   - *Why:* A user who just sees an error doesn't know if it's their fault or the app's, and silent failures could show wrong totals.
   - *How:* Show something like "We couldn't read this file. Right now we support BAC and Banco Nacional. Make sure you downloaded the CSV statement from your bank." Never show partial data from a file that failed.
3. **Handle both colones and dollars correctly.** (Our suggestion in class.)
   - *What:* Read the currency of each transaction and never mix them.
   - *Why:* In Costa Rica many people have accounts in both colones and dollars. Adding them together as if they were the same would give totally wrong numbers.
   - *How:* Store the currency with every transaction, show totals per currency, and test with files in both.
4. **Support Spanish and English.** (Our suggestion in class.)
   - *What:* Make the interface available in both languages.
   - *Why:* Most users will be Spanish speakers, and people who aren't comfortable with English shouldn't be left out of an app about their own money.
   - *How:* Keep all interface text in language files instead of in the code, with Spanish as the default.

**Proposed requirements:**

- *REQ-F1:* The system shall allow new banks and new CSV template versions to be added through configuration, without changing the import code.
- *REQ-F2:* When an imported file does not match any supported template, the system shall reject the whole file, import no data from it, and show a message that lists the supported banks.
- *REQ-F3:* The system shall store the currency of every transaction and shall never add amounts in different currencies together.
