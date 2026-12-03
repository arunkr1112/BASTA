Samajh gaya. Do cheezein karta hu: (1) login ke baad seedha Live dashboard (default setup ke saath), aur (2) menu ko school ke har area ke sections me badalta hu, jisme har section ka apna Dashboard (KPIs ke saath) aur uske related sub-menus hon. Pages sirf description rakhunga, jaisa aapne kaha.


Continue

Vidyalaya – Clickable Prototype
Artifact·Only you
Ho gaya (same link, refresh karke dekho): https://claude.ai/artifact/Hz4CpJ8pTvJnQjKyisCDZv
1. Login ke baad seedha Live dashboard
Ab Sign in karte hi go-live ke baad wala dashboard khulta hai, default setup (Sunrise Public School) ke saath. Setup ke steps dobara karne nahi padte. Setup dekhna ho to Settings → School Configuration me saare steps hain, aur wahin ek "Demo: restart as a new school" button hai jo naye-school mode me wapas le jaata hai.
2. Naya menu: 13 sections, 100 items
Har section ek accordion hai (jis page par ho wahi section khula rehta hai). Har section ke andar pehla item uska Dashboard hai ("Dashboard" tag ke saath). Pages par sirf description hai, jaisa aapne kaha.
Section
Dashboard me kya KPIs aayenge (kuch examples)
Students (11 items: Directory, Add Student, Admissions, Attendance, Results & Report Cards, Fees & Dues, Health, Certificates, Discipline, Leave & Pickup, Promotions)
enrolled aur new this month, attendance trend, chronic absentees (<75%), seat utilisation, at-risk students, fee dues, retention
Teachers & Staff (9)
headcount, present/on leave, student-teacher ratio, teaching load, substitution periods, vacancies, payroll cost, attrition
Academics (9)
syllabus coverage, homework completion, subject-wise average, pass %, lesson plans pending
Finance (8)
collected today/month, collection rate vs target, outstanding aur ageing, defaulters, cash vs online, expenses vs income
Transport (8)
buses on road, riders, on-time rate, route seat utilisation, documents expiring, fuel cost per km
Library, Inventory & Assets, Hostel, Health & Safety, Parents & Communication, Compliance, Reports
har ek ka apna dashboard aur sub-menus
Settings (9)
School Configuration, Users & Access, Integrations, Data Import, Audit Logs, Backup, Billing, Year Rollover, Support
Dashboard ke page par KPIs ke saath charts/insights aur action items ki list bhi dikhti hai, taaki pata chale wahan kya aayega. Baaki items par "What this page will cover" ki list hai.
3. Main dashboard par "School at a glance"
Upar ke action items aur KPIs ke neeche ab 8 tiles hain (Students, Staff, Academics, Finance, Transport, Library, Communication, Compliance). Har tile apne section ka dashboard kholti hai, jisse ek hi screen se poora school dikhta hai.
Dhyan dene wali baatein
	•	Jo screens pehle se asli hain wo apne naye section me hi hain (jaise Student Directory, Admissions, Staff Directory, Timetable, Fee Structure).
	•	Students aur staff ki counts aapke data se aati hain. Baaki tile figures aur charts sample hain aur "Sample" label ke saath.
	•	Maine ise script-level check se chalaya hai (saare menu links kisi page se jude hain), par khud browser me click karke test nahi kiya. Menu bahut lamba hai, to agar kuch order ya naam theek na lage to bata dena.
Aage
Ab menu final lage to agle step me hum dashboards ko asli KPI cards aur charts ke saath banana shuru kar sakte hain. Mera suggestion hai ki Student Dashboard se shuru karein, kyunki uska data (students, attendance, fees, admissions) pehle se hamare paas hai.

ab ham user dedicated page draft karne pe focus karenge. for example agar koi user login Karta h and wo Admin h uska to hamne bna lia ki use kon sa page dikhega. and maan lo wo user Teacher ho and login kia to use Admin wale section nhi dikhane n. same agar wo Student ho to kya dikhega and agar wo parrent to to usake liye kya hoga and aur bhi type ke user ho sakte h. unhe ham roles ke basis pe controll krenge. ham one by one sab page pe kaam karenge. to tum pahle type of user and unka day to day nature of usase define karo ek table me. then ham usape kaam krenge

Pehle role-wise structure define karte hain. Neeche teen tables hain: leadership, school staff, aur parents/bahar ke log. Har role ka roz ka kaam, kya dikhna chahiye aur kya nahi dikhna chahiye likha hai.
A. Management aur academic leadership
Role
Kaun
Mostly kis par
Roz ka kaam
Kya dikhega (scope)
Kya nahi dikhega
Owner / Trustee
School ka malik ya trust member
Phone + web
Fee collection, admissions vs target, enrolment, complaints dekhna. Bade kharche approve karna
Poora school, saari branches (mostly read-only)
Student ke private notes, kuch bhi edit karna
Principal / Vice Principal
Branch head
Phone + web
Approvals (leave, TC, concession), attendance aur results monitor karna, staff aur escalations
Apni branch ka sab kuch
Staff ki bank details
Academic Coordinator / HOD
Wing ya department head
Web
Syllabus, lesson plans, timetable, exam moderation, teacher observation
Apna wing ya department
Fees, payroll
Admin (ban chuka)
Office admin
Web
Setup, users, data fixes, approvals
Sab kuch
Kuch nahi
B. School staff
Role
Mostly kis par
Roz ka kaam
Kya dikhega
Kya nahi dikhega
Class Teacher
Phone + web
Subah attendance, homework, parents se baat, class ki leave, report card remarks
Apni class ke students aur parents
Dusri classes, fee amounts
Subject Teacher
Phone + web
Timetable, marks entry, lesson plan, homework
Jin classes ko padhata hai
Fees, health records
Exam In-charge
Web
Exam schedule, hall tickets, marks lock, results
Saare exams aur marks
Fees, payroll
Accountant / Fee Clerk
Web
Counter par fee lena, receipts, dues, refunds, day-end closing
Sab students ka fee data aur accounts
Marks, health, discipline
HR / Payroll
Web
Staff records, leave, salary run
Staff ka data
Student data
Front Office / Admission Counsellor
Web
Enquiries, walk-ins, visitor pass, admission follow-up, gate pass
Enquiries, visitor log, students ke basic contact
Fee ledger, marks
Librarian
Web
Issue, return, fines, catalogue
Library aur members
Fees, marks
Transport In-charge
Web + phone
Routes, vehicles, allocation, delays, document expiry
Transport aur uske riders
Marks, fees (transport fee ke alawa)
Driver / Attendant
Sirf phone app
Trip start/end, bachon ki boarding attendance, SOS
Sirf apne route ke students (naam aur stop)
Baaki sab
Hostel Warden
Web + phone
Room allotment, passes, mess, raat ki attendance
Hostel ke boarders
Day scholars ka data
Health Room Nurse
Web + phone
Visits, medicines, parents ko call
Health records
Fees, marks
Inventory In-charge
Web
Stock, purchase orders, issues
Inventory aur vendors
Student data
Counsellor
Web
Sessions, notes, parent meetings
Sirf apne assigned students (strictly confidential)
Baaki sab
C. Parents aur bahar ke log
Role
Mostly kis par
Roz ka kaam
Kya dikhega
Kya nahi dikhega
Parent / Guardian
Phone (app, WhatsApp)
Attendance aur homework dekhna, fee bharna, notices, leave apply, teacher se chat, bus track, results
Sirf apne bachche (ek se zyada ho to switch)
Dusre students
Student (mostly Class 6+)
Phone + laptop
Timetable, homework, study material, results, library, notices
Sirf apna record
Fees, dusre students. Chhote bachchon ka login nahi hota, sirf parent ka
Applicant / Guest (prospective parent)
Public web
Enquiry, school info, application form, documents upload, status track, application fee
Sirf apni application
Baaki sab
Alumni (optional)
Web
Certificate request, events
Apna purana record
Baaki sab
Auditor / Inspector
Web (time-bound)
Reports aur documents dekhna
Read-only, limited time, limited modules
Personal contact details, edit karna
Control kaise karenge (mera suggestion)
	0.	Role batata hai kya kar sakte hain.
	0.	Scope batata hai kiska data (branch, class, apne bachche, apna route).
	0.	Responsibility flags extra kaam jodte hain, jaise Class Teacher, HOD, House Master. Inke liye alag role nahi banate.
	0.	Ek insaan ke multiple roles ho sakte hain (teacher + coordinator), to role switcher hoga.
	0.	Har role ka apna home screen aur menu hoga. Teacher ko Admin ka menu dikhega hi nahi, sirf hide nahi hoga.
Build ka order (mera suggestion)
	0.	Parent (sabse zyada users)
	0.	Teacher (Class aur Subject)
	0.	Student
	0.	Accountant
	0.	Principal
	0.	Front Office / Applicant
	0.	Baaki roles
Ek cheez dhyan me rakhni hai: abhi Users & Access me sirf 7 roles hain, ise is list ke hisaab se badhana padega.
Table me kuch add, hata ya merge karna ho (jaise Owner aur Principal alag rakhein ya ek, ya Counsellor aur Nurse ko pehle phase me chhod dein) to bata do. Theek lage to hum Parent se shuru karenge.

sab thik h. tum user ki list badhao agar badhana padega to and kaam karna suru karo one by one

Vidyalaya – Clickable Prototype
Artifact·Only you
Parent role ka pehla draft ban gaya hai (same link, refresh karke dekho): https://claude.ai/artifact/Hz4CpJ8pTvJnQjKyisCDZv
1. Roles ki list badhayi
Table me 5 roles aur jode hain: Group / Head Office (chain schools ke liye), Security / Gate Guard, Shop / Canteen Operator, Data Entry Operator aur Activity Coach. Users & Access ke roles table me ab 26 roles hain, scope ke saath (permission matrix aur invite ke role dropdown bhi inse bharte hain).
2. Parent experience
Kaise dekhein: Sign in page par Parent tab chuno aur Sign in dabao. Staff tab abhi bhi Admin dashboard kholta hai.
Parent ka alag mobile-style app hai (beech me phone jaisa column, neeche tab bar), Admin wale layout se bilkul alag. Parent ko Admin ka koi menu nahi dikhta, aur URL me Admin ka page likh bhi do to wapas Parent home par aa jaata hai.
Home: bachche ka card, aaj ki attendance, is mahine ka %, fee due aur "Pay now", 8 quick actions, latest notices. Do bachche hain to upar naam ke chips se switch hota hai.
Banne wale pages (8): Attendance (mahine ka calendar), Fees (schedule, receipts, pay), Notices, Homework, Results (marks, grade, rank, teacher remark), Timetable, Leave application, Events & PTM. Sirf description wale (5): Bus tracking, Messages, Documents, Health, Profile & consent.
3. Admin ke saath jodna
	•	Parent leave apply kare to wo Admin ke Approvals me aata hai aur badge badhta hai.
	•	Parent fee bhare to Admin ke dashboard ka "Collected today" badhta hai, aur Audit Logs me entry aati hai.
	•	Notices aapke Calendar setup (key dates, vacations, events) se bante hain. Grades aur remarks Exam Setup se, timetable Timetable se, aur fee amounts Fee Setup se aate hain.
Dhyan dene wali baatein
	•	Attendance aur marks deterministic sample values hain, real nahi. Parent ka naam bachche ke surname se bana hai ("Mr. ...").
	•	Maine saare Parent pages ko test data par chalakar dekha ki koi error nahi aata, par browser me khud click karke nahi. Aap Parent se leave apply karke Admin me Approvals check kar lena.
	•	Student tab abhi message dikhata hai, aur Teacher login abhi nahi hai.
Aage
Order ke hisaab se agla role Teacher hai (Class Teacher aur Subject Teacher). Parent me kuch badalna ho (jaise pages ya home layout) to pehle bata do, warna Teacher shuru karte hain.

That's cool. specially i like the mobile view of this. I also want to create webpage view but please don't remove the mobile view. if person open on mobile, they should see the current layout. 
Jab ye ho jaye to tum apane next task pe jump kr jana

Continue

Continue

Test harness me ek duplicate declaration thi (meri test script ki galti), app code ki nahi. Use hata kar dobara chalata hu.

Vidyalaya – Clickable Prototype
Artifact·Only you
Dono kaam ho gaye (same link, refresh karke dekho): https://claude.ai/artifact/Hz4CpJ8pTvJnQjKyisCDZv
1. Parent ka web view
Mobile layout bilkul waisa hi hai. Screen width 900px se zyada ho to automatically web layout dikhta hai, aur phone par purana mobile layout.
Web layout me:
	•	Left sidebar me saare 14 pages (Home, Attendance, Homework, Timetable, Results, Fees, Notices, Leave, Events, Bus, Messages, Documents, Health, Profile) aur niche Log out.
	•	Header me bachche ke chips, aur content multi-column grid me (Home par 3 columns: bachche ka card, KPI tiles, fee card, quick actions, notices).
	•	Attendance me calendar ek taraf aur stats dusri taraf.
2. Next task: Teacher role
Mobile aur web dono layout me, wahi shell use hua hai.
Login kaise karein: Sign in page par Staff tab me mobile number likho. Role number se tay hota hai (Staff directory ke hisaab se):
	•	Admin: 9876543210
	•	Teacher: 9876543214 (Meena Gupta, Class 1-A ki class teacher)
	•	Parent: koi bhi number, Parent tab chuno
Ye demo logins sign-in card ke neeche likhe bhi hain.
Teacher ke pages:
	•	Home: class teacher card (attendance marked/pending), aaj ke periods, leave requests ka count, marks pending, quick actions, notices
	•	Attendance: class ki list me har bachche ke liye P / L / A, aur Save
	•	My students: list parent ke mobile ke saath
	•	Homework: assign karne ka form
	•	Marks entry: exam (Exam Setup se), subject (uski mapping se), har student ke marks
	•	Timetable: uske subjects aur classes ke hisaab se
	•	Leave requests: apni class ke parents ki leave, Approve/Reject
	•	Messages, Lesson plans aur Profile abhi sirf description
Class chips se wo apni classes (class teacher wali aur subject wali) ke beech switch karta hai. Teacher ko Admin ka koi page nahi dikhta, aur URL me likhne par bhi wapas Teacher home par aa jaata hai.
3. Teacher, Parent aur Admin ka jod
	•	Teacher attendance save kare to Admin ke Attendance page par us class ka status "Marked" ho jaata hai, aur absent bachche ka Parent app me "Absent" dikhta hai.
	•	Teacher homework assign kare to wo Parent ke Homework me turant aata hai.
	•	Parent leave apply kare to wo Teacher ke Leave requests me aati hai. Teacher approve kare to Admin ke Approvals se bhi hat jaati hai, aur Audit Logs me teacher ke naam se entry hoti hai.
Dhyan dene wali baatein
	•	Maine Teacher aur Parent ke saare pages ko test data par chalakar dekha, koi error nahi aaya. Browser me khud click karke nahi dekha, aur web layout (CSS) ka visual check bhi nahi hua. Ek baar mobile aur laptop dono width par dekh lena.
	•	Marks entry abhi Parent ke Results me nahi jaati (wahan sample marks hi dikhte hain). Wo link agle pass me jod dunga.
	•	Timetable teacher ke mapping se banta hai, isliye 9 periods/week dikhte hain.
Aage
Order ke hisaab se agla role Student hai. Shuru karun, ya pehle Parent/Teacher me kuch badalna hai?

order ke hisab se next task karo

Continue
Vidyalaya – Clickable Prototype
Artifact·Only you
Student role ready hai (same link, refresh karke dekho): https://claude.ai/artifact/Hz4CpJ8pTvJnQjKyisCDZv
Student kaise dekhein
Sign in page par Student tab chuno aur User ID me ADM-0091 likho (Class 8-B ka student). Sign-in card ke neeche demo logins ki line me ye bhi likha hai. Users & Access me student ka login ID admission number rakha tha, isliye wahi use hua hai.
Student ke liye mobile aur web dono layout hain (Parent aur Teacher wale shell par hi bane hain).
Student ke pages (roz ka kaam)
	•	Home: naam aur class ka card, attendance %, homework due ka count, agla exam, aaj ki classes, homework to finish, quick actions
	•	Timetable: poore hafte ka grid, aaj ki row highlighted, period ke time ke saath
	•	Homework: har item par "Mark as done" (done/not done toggle hota hai)
	•	Attendance: apna mahine ka calendar aur stats
	•	Results: subject-wise marks, grade, rank, teacher remark
	•	Notices & events
	•	Study material, Library, Profile: abhi description ya sample rows (Library me sample books, "[Book title]" placeholder ke saath)
Student ko na Admin ka menu dikhta hai, na Parent ya Teacher ka. URL me Admin ka page likhne par wapas Student home par aa jaata hai. Student ke pages me fees nahi hain, jaisa table me tay hua tha.
Roles ke beech ke links
	•	Aaj ki classes Admin ke Timetable (grid), bell schedule ke time aur Academic Structure ke subject-teacher se aati hain.
	•	Teacher ki di hui homework student ko bhi turant dikhti hai (Parent ko pehle se dikhti thi).
	•	Teacher ki Marks entry ab Results me aati hai. Pichhli baar jo link baaki tha wo ab jod diya hai. Teacher EVS ke marks bhare to Parent aur Student dono ke Results me "18 / 20" jaise asli marks dikhte hain, grade usi se nikalta hai.
	•	Teacher ne jis bachche ko Absent mark kiya, wo Student ke Attendance calendar me bhi aaj ki date par Absent dikhta hai.
Dhyan dene wali baatein
	•	Student ke baaki marks, rank aur attendance sample values hain. Chhote bachchon (Class 5 tak) ka login nahi hota, sirf Parent ka, ye abhi sirf design decision hai, system me enforce nahi kiya.
	•	Maine saare Student pages ko test data par chalakar dekha, koi error nahi aaya, aur marks wala link bhi script se check kiya. Browser me khud click karke nahi dekha, to ek baar mobile aur laptop dono width par dekh lena.
Aage
Order ke hisaab se agla role Accountant hai (fee counter, receipts, dues, refunds, day-end closing). Shuru karun, ya pehle Student me kuch badalna hai?

start next one

Vidyalaya – Clickable Prototype
Artifact·Only you
Accountant role ready hai (same link, refresh karke dekho): https://claude.ai/artifact/Hz4CpJ8pTvJnQjKyisCDZv
Kaise dekhein
Sign in page par Staff tab me mobile 9876543219 (Sanjay Kumar, Accountant) likho. Ye number Staff directory se match hota hai, isliye role apne aap Accountant ban jaata hai. Demo logins ki line me ye bhi jod diya hai.
Accountant ko Admin wale layout (sidebar + wide tables) me hi apna alag menu milta hai, kyunki ye role mostly laptop par kaam karta hai. Usko academics, health ya setup ka koi page nahi dikhta, aur URL me likhne par bhi wapas Accounts Home par aa jaata hai.
Accountant ke pages
	•	Home: aaj ki collection, receipts, dues outstanding, defaulters, refunds pending aur day status ke KPIs. Action items, mode-wise collection aur latest receipts.
	•	Fee Collection (counter): naam, admission number ya parent mobile se student dhundo. Uske dues ki list me checkboxes (previous dues, Dec tuition, exam fee) aati hai. Payment mode (Cash/UPI/Card/Cheque) chuno aur receipt bano. Sibling wale student par Fee Setup ka 10% sibling concession apne aap lagta hai.
	•	Dues & Defaulters: kul overdue, age ke hisaab se buckets, class filter aur search. Har row par Remind aur Collect (Collect dabane se seedha counter khulta hai).
	•	Receipts & Refunds: saari receipts. Cancel ya Refund request kar sakte ho.
	•	Day-End Closing: mode-wise collection, drawer me expected cash, aap counted cash likho to difference turant dikhta hai, aur "Close the day".
	•	Fee Structure: sirf read-only view.
	•	Concessions, Expenses & Vendors aur Financial Reports abhi sirf description.
Roles ke beech ke links
	•	Counter par Dec tuition collect karo to Parent app me wo "All paid" ho jaata hai, aur Admin dashboard ka "Collected today" badhta hai.
	•	Parent app se fee bharo to wo Accountant ki receipts list me (mode UPI) aur day-end ke totals me aa jaata hai.
	•	Accountant ka Refund Admin ke Approvals me jaata hai. Principal approve kare to receipt "Refunded" ho jaati hai aur collection ghat jaata hai.
	•	Receipt cancel karne par Dec tuition Parent ko dubara "due" dikhta hai.
	•	Sab kuch Audit Logs me Sanjay Kumar ke naam se aata hai.
Dhyan dene wali baatein
	•	Opening figures sample hain (aaj ke ₹48,500 me se cash 18,500, UPI 22,000, card 8,000, aur drawer ka opening cash ₹10,000). Defaulters ki list (14 students) aur unke months deterministic sample hain.
	•	Maine saare Accountant pages aur ledger/concession calculation ko test data par chalakar dekha, koi error nahi aaya. Browser me khud click karke nahi dekha, to counter se receipt bana kar ek baar Parent app aur Admin me check kar lena.
	•	Receipt print aur Send to parent abhi sirf message dikhate hain.
Aage
Order ke hisaab se agla role Principal hai (approvals, school ka overview, staff aur escalations). Shuru karun, ya pehle Accountant me kuch badalna hai?

start karo principle ke liye

Continue

Vidyalaya – Clickable Prototype
Artifact·Only you
Principal role ready hai (same link, refresh karke dekho): https://claude.ai/artifact/Hz4CpJ8pTvJnQjKyisCDZv
Kaise dekhein
Staff tab me mobile 9876543210 (Dr. Anita Sharma, Principal) likho. Ek zaroori badlav: pehle yahi number Admin ka default login tha. Ab Principal ka number hai, aur Admin ka default login 9876500000 ho gaya hai (sign-in me pehle se bhara rehta hai). Demo logins ki line me sab likhe hain.
Principal ke pages
	•	Home: "Needs your decision" action items, 6 KPIs (students present, staff present, pending approvals, collected today, overdue fees, open escalations), upar se Approve/Reject seedha, aur aaj sabse kam attendance wali classes.
	•	Approvals: leave, concession, TC, admission aur Accountant ke refunds, sab ek inbox me.
	•	Attendance aur Students: class-wise attendance aur student directory.
	•	Staff & Substitutions: aaj kaun se teachers absent hain, unke kitne periods uncovered hain, aur substitute chunkar Assign karna.
	•	Academic Overview: class-wise syllabus coverage, class teacher, marks entry status aur average.
	•	Fee Overview: collection aur dues (counter ka kaam nahi), class-wise overdue aur sabse bade dues.
	•	Send Notice: title, message aur audience (Everyone / Parents / Students / Staff) chunkar bhejna.
	•	Escalations aur Management Dashboard abhi sirf description.
Principal ko setup, billing, payroll ya Accountant ke counter ke pages nahi dikhte, aur URL me likhne par bhi wapas Principal home par aa jaata hai.
Roles ke beech ke links
	•	Notice bhejo to wo us audience ke app me turant dikhta hai (Parent, Student, Teacher ke Notices me).
	•	Substitute assign karo to Teacher ke Home par "Substitution today" card aata hai (kaun sa period, kis class me, kiski jagah).
	•	Teacher marks enter kare to Academic Overview me us class ka "Marks entered" hota hai.
	•	Approve/Reject par Audit Logs me Dr. Anita Sharma ke naam se entry hoti hai. Admin dashboard ka "teachers absent aur periods uncovered" ab isi data se aata hai (pehle static tha), aur "Staff present" bhi.
Dhyan dene wali baatein
	•	Aaj ke absent teachers date ke hisaab se tay hote hain (maine Meena Gupta ko chhod diya taaki Teacher demo ulajhe nahi). Syllabus %, class averages aur escalations sample hain.
	•	Maine Principal ke pages aur absent/substitution logic ko test data par chalakar dekha. Browser me khud click karke nahi dekha, aur ek chhota gap rahe gaya: test data me teachers ke periods kam the, isliye asli data me uncovered periods ka count ek baar aap Principal login se check kar lena.
	•	Notices ka audience filter (Parent ko "Staff" notice nahi dikhna) code me hai, par maine use alag se run karke verify nahi kiya. Ek notice "Staff" ko bhej kar Parent login me check kar lena.
Aage
Order ke hisaab se agla role Front Office / Applicant (Guest) hai (enquiries, visitor pass, admission follow-up aur prospective parent ka public flow). Shuru karun, ya pehle Principal me kuch badalna hai?

ok, next pe kaam karo

Vidyalaya – Clickable Prototype
Artifact·Only you
Front Office aur Applicant (Guest) dono ready hain (same link, refresh karke dekho): https://claude.ai/artifact/Hz4CpJ8pTvJnQjKyisCDZv
1. Front Office (staff login)
Staff tab me mobile 9876543222 (Kiran Bajaj, naya Front Office staff, Staff directory me jod diya hai). Admin wale layout me apna alag menu aata hai.
	•	Home: "To do now" (nayi online applications, visitors jo abhi bhi andar hain, open follow-ups, booked visits) aur 6 KPIs. Andar ke visitors aur parents ki booked school visits ki list.
	•	Visitors: naam, mobile, kis se milna hai (Staff list se), purpose chuno aur pass issue karo. Register me Check out button hai.
	•	Gate Passes: student dhundo, reason aur pickup karne wale ka naam aur relation likho, pass issue karo.
	•	Enquiries & Admissions: wahi pipeline jo pehle bana tha, aur Student Contacts (directory).
	•	Follow-ups: har open enquiry ki call list.
Front Office ko fees, marks, payroll ya setup nahi dikhta, aur URL se bhi wahan nahi ja sakta.
2. Applicant / Guest (prospective parent)
Sign-in page ke neeche ek naya link hai: "Applying for admission? Start here". Isme login nahi lagta. Ye bhi mobile aur web dono layout me hai.
	•	Home: school ka naam, board, shehar, classes (School Setup se), admissions open, window (Calendar se), application fee, jin documents ki zarurat hai (Admission Settings se), aur har class me kitni seats bachi hain (Academic Structure aur Students se).
	•	Apply now: bachche aur parent ki details aur documents tap karke chunna. Submit karne par reference number milta hai.
	•	Application status: 4 steps (Application received, Visit/interaction, Admission offer, Admitted). Application fee aur admission fee yahin bhar sakte hain.
	•	Book a visit aur Contact (School Setup ke address, phone aur email se).
3. Roles ke beech ke links
	•	Applicant ki application seedha Admissions pipeline me "Enquiry" stage par aati hai (source: Website) aur Front Office Home par "to review" me dikhti hai.
	•	Front Office ya Admin pipeline me card aage badhaye to Applicant ka status apne aap badalta hai. "Admitted" par student record banta hai aur admission number applicant ko dikhta hai.
	•	Application aur admission fee Accountant ki receipts aur "Collected today" me aati hai (mode UPI).
	•	Visit book karne par Front Office Home par dikhta hai.
	•	Gate pass issue karne par Parent app ke Home par "Early leave pass" card aata hai.
	•	Sab kuch Audit Logs me aata hai.
Dhyan dene wali baatein
	•	Admission fee sirf Class 1 ke liye Fee Setup me bhari hai, isliye dusri class me "Pay admission fee" button nahi dikhega.
	•	Maine saare naye pages ko test data par chalakar dekha (Applicant ke dono states: application ke bina aur application ke saath), koi error nahi aaya. Browser me khud click karke nahi dekha, to ek baar Applicant se apply karke Front Office me dekh lena.
	•	Guest ka link abhi sign-in page par hai. Asli product me ye school ki public website par hoga.
Aage
Ye table ke sabse zaruri roles ho gaye (Parent, Teacher, Student, Accountant, Principal, Front Office, Applicant). Baaki roles ke liye (Exam In-charge, HR, Librarian, Transport In-charge, Driver, Hostel Warden, Nurse, Inventory, Counsellor, Owner, Group Admin, Alumni, Auditor) mera suggestion hai ki pehle Driver / Transport In-charge karein, kyunki unka mobile flow (trip, boarding attendance) alag hai. Aap bata do kaun sa chahiye, ya kuch purane roles me badlav karna hai?

hn pahle Driver / Transport In-charge karo

Vidyalaya – Clickable Prototype
Artifact·Only you
Driver aur Transport In-charge dono ready hain (same link, refresh karke dekho): https://claude.ai/artifact/Hz4CpJ8pTvJnQjKyisCDZv
Naye logins (Staff tab me mobile)
	•	Driver: 9876543221 (Ramesh Prasad, Route 1)
	•	Transport In-charge: 9876543225 (Alok Pandey)
Staff directory me 3 naye log jode hain (Mahesh Yadav aur Dinesh Kumar, Route 2 aur 3 ke driver, aur Alok Pandey), aur sign-in ke neeche demo logins ki line me ye bhi likhe hain.
1. Driver app (sirf mobile)
Laptop par bhi ye hamesha phone jaisa column dikhta hai, kyunki ye role sirf phone par chalta hai.
	•	Home: route, vehicle, stops aur students ki count, trip ka status, aur bada Start trip button. Vehicle check poora kiye bina trip start nahi hota.
	•	Trip: abhi ka stop, us stop ke students aur har bachche ke saamne Board button. "Leave this stop" se agla stop, aur aakhri stop par trip end hota hai.
	•	Vehicle check: 7 items ki checklist (tyres, brakes, lights, first-aid, fire extinguisher, GPS, attendant).
	•	Students on my route: naam, class, stop aur parent ka mobile.
	•	SOS & issues: bada SOS button, aur breakdown, delay, accident ya behaviour ka report form.
2. Transport In-charge (web)
Admin wale layout me apna alag menu hai.
	•	Home: "Needs attention" (SOS, open issues, expiring documents, jo routes start nahi hue), KPIs (buses on road, riders, open issues, SOS, expiring documents), aur aaj ke trips ki table.
	•	Live Tracking: har route ke liye stop-by-stop progress line.
	•	Routes & Stops: har route ka occupancy, aur Vehicles & Drivers: insurance aur fitness expiry ke tags (UP32 AB 3456 ki insurance 20 Dec 2026 ko expire hogi, isliye wo "In 20 days" dikhti hai).
	•	Student Allocation: student dhundo aur stop assign karo.
	•	Alerts & Issues: drivers ke SOS aur reports, Acknowledge aur Resolve ke saath. Transport Fees abhi description.
3. Roles ke beech ke links
	•	Parent app ka Bus tracking ab asli hai. Bachche ka route aur stop, aaj ka status ("Not started yet", "On the way. 2 stop(s) to go", "Bus is at your stop", "Trip completed"), stops ki list aur pickup/drop time. Ye sab driver ke Start trip aur Leave this stop se badalta hai.
	•	Driver ka SOS Transport In-charge ke alerts me aata hai aur Principal ke Home par bhi ek action item bankar dikhta hai (Principal ko tr-alerts kholne ki permission di hai).
	•	Driver ka reported delay Parent ke bus page par "Delay reported" tag dikhata hai.
	•	Allocation badalne par Parent aur Driver dono ki list badalti hai.
	•	Sab kuch Audit Logs me us user ke naam se aata hai.
Dhyan dene wali baatein
	•	Student-stop mapping demo ke liye: Students data me transport ka column nahi tha, isliye maine har 4th student (aur Parent demo ke dono bachche) ko deterministic tareeke se route aur stop de diye hain. Asli product me ye Student form ke "Uses school transport" aur Student Allocation se aayega.
	•	Route stops badle: Operations Masters me ab har route ke 3 stops hain (pehle 1 the), aur routes ka "Stops" count 3 kar diya.
	•	Test: maine saare Driver, Transport aur Parent bus pages ko test data par chalakar dekha, koi error nahi aaya. Browser me khud click karke nahi dekha. Ek baar Driver se Vehicle check, Start trip aur SOS dabakar Parent aur Transport In-charge me check kar lena.
	•	Live tracking me map nahi hai, sirf stop-by-stop progress (GPS integration ke bina).
Aage
Baaki roles bache hain: Exam In-charge, HR/Payroll, Librarian, Hostel Warden, Health Nurse, Inventory, Counsellor, Security Guard, Owner, Group Admin, Alumni, Auditor. Mera suggestion hai ki ab Owner / Trustee karein (sabse bada stakeholder, aur uska dashboard pehle se hamare Management Dashboard idea se jud jaata hai). Ya aap koi aur chuno.
