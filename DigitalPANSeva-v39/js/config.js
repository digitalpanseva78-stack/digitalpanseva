/* SETTINGS: yahan apni details dalein. */
window.DS_CONFIG={
  /* ADMIN LOGIN: Online (Supabase) mode me admin ka email/password Supabase me rehta hai (ADMIN-SETUP.sql se set hota hai). Yahan password public ho jata hai, isliye real password yahan na likhein. Ye sirf demo mode ke liye hai. */
  admin:{email:'digitalpanseva78@gmail.com',password:'demo-only-change-me'},
  /* ONLINE BACKEND (Supabase). Setup ke baad dono values yahan paste karein (setup/SETUP.md dekhein).
     Khali rahne par site DEMO mode me chalegi (data sirf is browser me). */
  supabase:{url:'https://nxblmnmakcufhyrcoxnr.supabase.co',anonKey:'sb_publishable_EYtNkOm9D2P-eB0VVk8Xgw_H2hEO4Eb'},
  /* DEMO RESELLER LOGIN (sirf demo mode me chalta hai, login page par dikhta hai). Live karte waqt null kar dein. */
  demoUser:null,
  /* WALLET: customer is UPI par paise bhejta hai, UTR daalta hai, aap approve karte hain. Apni UPI ID yahan likhein. */
  /* CUSTOMER SUPPORT: apna phone, email aur WhatsApp number (91 ke saath) yahan likhein. Sab pages me apne aap lag jayega. */
  support:{phone:'+91 9576239148',email:'digitalpanseva78@gmail.com',whatsapp:'919576239148',channel:'https://whatsapp.com/channel/0029VbD0UXI002T4feMc1g0b',hours:'10:00 AM to 05:00 PM'},
  wallet:{upiId:'9576239148@ybl',payeeName:'Digital PAN Seva',minTopup:100},
  /* REGISTER ME EMAIL OTP: false = abhi OTP band (seedha register). Wapas chalu karne ke liye true karein. */
  emailOtp:false,
  /* PARTNER PAYMENT: false = abhi payment/UPI nahi chahiye, seedha free customer account banega. UPI ID set karke true karein to partner plan + payment chalu. */
  requirePayment:true,
  /* Email OTP: emailjs.com par free account banakar teen values yahan bharein.
     Khali rahne par OTP "demo mode" me screen par dikhega (email nahi jayegi). */
  emailjs:{serviceId:'',templateId:'',publicKey:''},
  /* Demo charges. Asli rate aap khud tay karein. */
  fees:{'PAN e-KYC Instant':110,'PAN e-Sign':110,'Offline PAN New':110,'Minor PAN':110,'PAN Correction':110,'PAN Reprint':70,'Photo Crop':0,'PAN Download':0},
  commission:20
};
