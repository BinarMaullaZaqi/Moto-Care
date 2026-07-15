/**
 * MotoCare AI Self-Diagnosis Engine
 * Designed for University AI Introduction Course Mini Project
 * Uses a heuristic rule-based expert system to diagnose motorcycle issues.
 */

const DIAGNOSTIC_DATABASE = {
  // --- ENGINE & POWER ISSUES ---
  'engine_hard_start_battery': {
    title: 'Aki Lemah atau Starter Rusak',
    severity: 'kuning', // hijau, kuning, merah
    probability: '85%',
    description: 'Motor sulit dihidupkan terutama menggunakan elektrik starter, tetapi bisa menyala ketika di-engkol (kick starter). Bunyi starter terdengar lemah atau hanya berbunyi "tek-tek".',
    causes: [
      'Tegangan aki di bawah 12.4 Volt (aki soak).',
      'Terminal aki kendur atau berkarat.',
      'Dianjurkan cek dinamo starter jika aki masih bagus.'
    ],
    solutions: [
      'Gunakan kick starter untuk menyalakan motor sementara waktu.',
      'Buka penutup aki, bersihkan terminal dari kerak putih menggunakan air hangat dan sikat gigi.',
      'Gunakan multimeter untuk mengukur tegangan aki (minimal 12V saat kontak ON).',
      'Jika aki sudah berumur > 2 tahun, lakukan pengisian ulang (charge) atau ganti aki baru.'
    ],
    difficulty: 'Mudah',
    estimatedCost: 'Rp 150.000 - Rp 350.000 (Aki baru)',
    actionRequired: 'Dapat diperbaiki sendiri atau ke bengkel terdekat jika memerlukan penggantian aki.'
  },
  'engine_hard_start_spark_plug': {
    title: 'Busi Kotor, Patah, atau Aus',
    severity: 'kuning',
    probability: '75%',
    description: 'Motor sulit dihidupkan baik dengan elektrik starter maupun kick starter. Kadang motor brebet sebelum mati total.',
    causes: [
      'Elektroda busi tertutup jelaga hitam (karbon) akibat campuran bahan bakar terlalu kaya.',
      'Celah (gap) busi terlalu lebar karena aus.',
      'Busi terkena cipratan oli atau air.'
    ],
    solutions: [
      'Lepas busi menggunakan kunci busi bawaan motor.',
      'Bersihkan elektroda busi menggunakan sikat kawat halus dan sedikit bensin.',
      'Atur ulang celah elektroda busi (biasanya 0.7 - 0.8 mm) menggunakan feeler gauge.',
      'Jika elektroda sudah bulat atau aus, segera ganti dengan busi baru yang orisinal.'
    ],
    difficulty: 'Sedang',
    estimatedCost: 'Rp 20.000 - Rp 60.000',
    actionRequired: 'DIY (Bisa dilakukan sendiri dengan kunci busi standar).'
  },
  'engine_brebet_clogged_filter': {
    title: 'Filter Udara Kotor atau Tersumbat',
    severity: 'hijau',
    probability: '80%',
    description: 'Motor terasa berat saat ditarik gasnya (brebet), kurang bertenaga pada kecepatan tinggi, dan konsumsi bensin terasa lebih boros.',
    causes: [
      'Debu dan kotoran menyumbat pori-pori filter udara.',
      'Filter udara basah akibat genangan air atau oli berlebih.'
    ],
    solutions: [
      'Buka box filter udara di samping mesin.',
      'Keluarkan elemen filter. Jika jenis kering kertas (viscous element), jangan disemprot angin bertekanan tinggi secara langsung karena merusak oli penyaringnya, cukup ketuk-ketuk ringan atau segera ganti jika sudah sangat hitam.',
      'Jika tipe busa konvensional, cuci dengan air sabun, peras (jangan dipelintir), keringkan, lalu beri sedikit oli bersih sebelum dipasang kembali.'
    ],
    difficulty: 'Mudah',
    estimatedCost: 'Rp 35.000 - Rp 80.000',
    actionRequired: 'Sangat mudah diganti sendiri di rumah.'
  },
  'engine_brebet_fuel_system': {
    title: 'Masalah Sistem Bahan Bakar (Injektor/Karburator Tersumbat)',
    severity: 'kuning',
    probability: '70%',
    description: 'Motor tersendat-sendat (brebet) saat berjalan, terutama ketika tuas gas dibuka mendadak. Kadang mesin tiba-tiba mati saat stasioner (idle).',
    causes: [
      'Kualitas bahan bakar buruk atau tercampur air.',
      'Lubang jet karburator (pilot jet/main jet) atau lubang injektor tersumbat kotoran halus.',
      'Filter bensin (fuel filter) sudah kotor.'
    ],
    solutions: [
      'Kuras tangki bensin jika dicurigai tercampur air atau kotoran.',
      'Gunakan cairan fuel injector cleaner yang dicampurkan ke dalam tangki bensin untuk membersihkan sistem injeksi.',
      'Bawa ke bengkel untuk membersihkan karburator (karbu cleaner) atau kalibrasi injektor menggunakan mesin pembersih ultrasonik.'
    ],
    difficulty: 'Sulit',
    estimatedCost: 'Rp 50.000 - Rp 120.000 (Jasa service)',
    actionRequired: 'Disarankan membawa ke bengkel resmi/umum tepercaya.'
  },
  'engine_exhaust_white_smoke': {
    title: 'Piston Ring Aus atau Seal Klep Bocor (Asap Putih)',
    severity: 'merah',
    probability: '90%',
    description: 'Knalpot mengeluarkan asap putih tebal (terutama pada motor 4-tak) disertai dengan volume oli mesin yang cepat berkurang secara drastis.',
    causes: [
      'Ring piston sudah aus sehingga oli mesin lolos ke ruang bakar.',
      'Dinding silinder baret akibat gesekan kering (jarang ganti oli).',
      'Seal klep (valve seal) mengeras dan bocor.'
    ],
    solutions: [
      'Segera periksa volume oli mesin dengan dipstick. Jika kurang, segera tambah agar mesin tidak macet (jammed).',
      'Hindari memacu kendaraan pada putaran mesin tinggi.',
      'Bawa ke bengkel untuk melakukan bongkar mesin setengah (turun mesin) guna mengganti ring piston, piston kit, dan seal klep.'
    ],
    difficulty: 'Sangat Sulit',
    estimatedCost: 'Rp 400.000 - Rp 1.200.000 (Tergantung jenis motor)',
    actionRequired: 'Bahaya! Harus segera ditangani oleh mekanik profesional sebelum silinder baret parah.'
  },
  'engine_exhaust_black_smoke': {
    title: 'Campuran Bahan Bakar Terlalu Boros (Asap Hitam)',
    severity: 'kuning',
    probability: '85%',
    description: 'Knalpot mengeluarkan asap hitam tipis sampai tebal, ujung lubang knalpot sangat berjelaga hitam pekat, dan busi cepat mati.',
    causes: [
      'Sensor O2 atau MAF pada motor injeksi kotor/rusak.',
      'Penyetelan sekrup udara karburator terlalu menutup (terlalu kaya bensin).',
      'Choke karburator macet dalam posisi menutup.'
    ],
    solutions: [
      'Cek tuas choke (jika ada) pastikan sudah kembali ke posisi semula.',
      'Bersihkan sensor-sensor injeksi atau lakukan reset ECU di bengkel resmi.',
      'Setting ulang sekrup udara karburator (putar searah jarum jam sampai mentok, lalu buka kembali sekitar 1.5 - 2.5 putaran sesuai standar pabrikan).'
    ],
    difficulty: 'Sedang',
    estimatedCost: 'Rp 30.000 - Rp 150.000',
    actionRequired: 'Setting karburator bisa sendiri, untuk sistem injeksi butuh scanner ECU di bengkel.'
  },
  'engine_noise_knocking': {
    title: 'Celah Klep Longgar atau Rantai Keteng Kendur',
    severity: 'kuning',
    probability: '80%',
    description: 'Terdengar suara ketukan logam bernada tinggi ("tik-tik-tik" atau "klotok-klotok") dari arah kepala silinder atau samping mesin saat mesin hidup.',
    causes: [
      'Celah klep (valve clearance) melebar akibat aus seiring pemakaian.',
      'Rantai mesin (cam chain / rantai keteng) kendur atau tensioner penekan rantai sudah lemah.'
    ],
    solutions: [
      'Lakukan penyetelan celah klep menggunakan feeler gauge sesuai spesifikasi standar motor Anda.',
      'Periksa lifter tensioner rantai keteng. Jika sudah aus, ganti tonjokan tensioner (tensioner lifter) dengan yang baru.',
      'Ganti rantai keteng jika memang sudah mulur melebihi batas toleransi.'
    ],
    difficulty: 'Sedang',
    estimatedCost: 'Rp 50.000 - Rp 200.000',
    actionRequired: 'Butuh ketelitian. Jika belum terbiasa, serahkan ke mekanik.'
  },
  'engine_cvt_noise_matic': {
    title: 'Roller Aus atau V-Belt Retak (CVT Matic)',
    severity: 'kuning',
    probability: '85%',
    description: 'Terdengar suara mendengung, berdecit, atau ketukan kasar ("kretek-kretek") dari bagian CVT (kiri belakang) saat motor matic berakselerasi.',
    causes: [
      'Roller pemberat sudah peyang (tidak bulat sempurna).',
      'V-Belt mengering, retak, atau aus.',
      'Rumah roller (pulley) kotor atau kekurangan gemuk khusus (grease CVT).'
    ],
    solutions: [
      'Buka cover CVT menggunakan kunci T 8.',
      'Bersihkan debu CVT menggunakan kuas dan pembersih rem (brake cleaner).',
      'Periksa kelayakan v-belt (jika retak-retak wajib diganti) dan bentuk roller (jika peyang wajib diganti).',
      'Lumasi bagian pin pulley dengan grease CVT tahan panas (jangan sampai terkena bidang v-belt).'
    ],
    difficulty: 'Sedang',
    estimatedCost: 'Rp 100.000 - Rp 250.000',
    actionRequired: 'Bisa dilakukan sendiri jika memiliki kunci pemegang pulley (tracker) CVT.'
  },

  // --- BRAKES ISSUES ---
  'brake_noise_grinding': {
    title: 'Kampas Rem Habis (Besi Gesek Besi)',
    severity: 'merah',
    probability: '95%',
    description: 'Terdengar suara gesekan kasar metalik ("sreeek-sreeek" atau "grek-grek") saat tuas rem ditekan. Daya pengereman berkurang drastis.',
    causes: [
      'Bahan gesek kampas rem habis total sehingga plat dudukan besi kampas langsung bergesekan dengan piringan cakram (disk) atau tromol.'
    ],
    solutions: [
      'SEGERA batasi penggunaan motor.',
      'Ganti kampas rem dengan yang baru.',
      'Periksa piringan cakram. Jika sudah tergores dalam, piringan cakram juga harus diganti atau dibubut agar tidak merusak kampas rem yang baru.'
    ],
    difficulty: 'Mudah',
    estimatedCost: 'Rp 40.000 - Rp 150.000',
    actionRequired: 'Bahaya! Ganti segera demi keselamatan berkendara.'
  },
  'brake_soft_spongy': {
    title: 'Masuk Angin pada Sistem Hidrolik (Rem Blong)',
    severity: 'merah',
    probability: '90%',
    description: 'Tuas rem cakram terasa sangat empuk, ringan saat ditekan, bahkan harus ditekan sampai mentok ke stang agar rem berfungsi (rem terasa blong).',
    causes: [
      'Adanya gelembung udara di dalam selang rem (master/kaliper).',
      'Minyak rem berkurang drastis atau kadaluarsa (menyerap air).',
      'Seal master rem robek atau bocor.'
    ],
    solutions: [
      'Periksa level minyak rem di kaca pengintai master rem atas.',
      'Lakukan proses pembuangan angin palsu (bleeding rem) dengan memompa tuas rem dan mengendurkan baut nepel pembuangan di kaliper bawah menggunakan kunci ring 8.',
      'Ganti minyak rem secara berkala (idealnya setiap 20.000 km atau 2 tahun).',
      'Ganti piston/seal master rem jika rem tetap blong meskipun sudah di-bleed.'
    ],
    difficulty: 'Sedang',
    estimatedCost: 'Rp 30.000 - Rp 100.000',
    actionRequired: 'Sangat Penting! Lakukan pengerjaan ini dengan teliti atau bawa ke bengkel demi keselamatan.'
  },

  // --- ELECTRICAL ISSUES ---
  'electrical_dead_battery': {
    title: 'Sistem Pengisian Rusak (Kiprok/Alternator Lemah)',
    severity: 'merah',
    probability: '80%',
    description: 'Aki baru diganti tetapi cepat soak/tekor kembali dalam beberapa hari. Lampu utama redup saat mesin idle dan terang saat motor digas.',
    causes: [
      'Regulator-Rectifier (Kiprok) rusak sehingga tidak mengisi aki atau justru memberikan tegangan berlebih (overcharge) yang merusak aki.',
      'Spul pengisian (stator coil) terbakar atau mengalami korsleting.'
    ],
    solutions: [
      'Gunakan voltmeter untuk mengukur pengisian aki saat mesin hidup di putaran 3000 RPM (normal berada di kisaran 13.5V - 14.5V).',
      'Jika tegangan pengisian di atas 15V (overcharge) atau di bawah 12.8V (undercharge), periksa socket kiprok dan ganti kiprok jika perlu.',
      'Cek tahanan spul menggunakan avometer untuk memastikan lilitan tidak terbakar.'
    ],
    difficulty: 'Sedang',
    estimatedCost: 'Rp 100.000 - Rp 350.000',
    actionRequired: 'Butuh multimeter untuk analisa akurat. Direkomendasikan ke bengkel spesialis kelistrikan.'
  },

  // --- SUSPENSION & TIRES ISSUES ---
  'suspension_wobbly_ride': {
    title: 'Bearing Roda Aus atau Komstir Kendur/Aus',
    severity: 'kuning',
    probability: '85%',
    description: 'Kemudi terasa tidak stabil, goyang/oleng saat melewati jalan bergelombang atau saat menikung, stang terasa berat atau bergetar di kecepatan tinggi.',
    causes: [
      'Laher/bearing roda depan atau belakang pecah atau aus.',
      'Bantalan setang (komstir / steering head bearing) aus, kurang gemuk, atau penyetelannya terlalu kencang/kendor.'
    ],
    solutions: [
      'Posisikan motor dengan standar tengah, angkat roda depan, lalu goyang roda ke kiri dan kanan. Jika terasa oblak, bearing roda harus diganti.',
      'Goyangkan garpu depan maju-mundur. Jika ada bunyi "kluk-kluk", komstir kendur atau pelor bajanya sudah aus.',
      'Ganti bearing roda yang aus (gunakan kode bearing yang sama, misal 6201, 6301).',
      'Setel ulang komstir atau ganti pelor komstir set yang baru dan lumasi dengan gemuk chassis.'
    ],
    difficulty: 'Sedang',
    estimatedCost: 'Rp 50.000 - Rp 180.000',
    actionRequired: 'Bisa diganti sendiri jika punya kunci-kunci dan palu/alat ketok laher.'
  }
};

class MotoCareDiagnostics {
  constructor() {
    this.currentStep = 'start';
    this.answers = {};
  }

  reset() {
    this.currentStep = 'start';
    this.answers = {};
  }

  // Returns the next prompt based on current state and user action
  getNextPrompt(userInput = '') {
    if (this.currentStep === 'start') {
      this.currentStep = 'choose_type';
      return {
        text: 'Halo! Saya adalah **Asisten Diagnosis Mandiri MotoCare berbasis AI**. Saya akan membantu Anda mendeteksi potensi kerusakan pada motor Anda sebelum Anda pergi ke bengkel.<br><br>Pertama, **apa tipe transmisi motor Anda?**',
        options: [
          { text: 'Automatic / Matic (V-Belt)', value: 'matic' },
          { text: 'Manual / Kopling (Rantai)', value: 'manual' },
          { text: 'Bebek / Cub (Rantai)', value: 'cub' }
        ]
      };
    }

    if (this.currentStep === 'choose_type') {
      this.answers.type = userInput;
      this.currentStep = 'choose_category';
      return {
        text: 'Baik, motor Anda bertipe **' + (userInput === 'matic' ? 'Matic' : userInput === 'manual' ? 'Manual Kopling' : 'Bebek/Cub') + '**.<br><br>Sekarang, **di bagian mana keluhan utama motor yang Anda rasakan?**',
        options: [
          { text: 'Mesin & Performa (Brebet, Loyo, Susah Nyala)', value: 'engine' },
          { text: 'Sistem Pengereman (Bunyi Kasar, Rem Blong)', value: 'brakes' },
          { text: 'Kelistrikan & Starter (Aki Soak, Lampu Redup)', value: 'electrical' },
          { text: 'Kemudi, Suspensi & Roda (Oleng, Stang Berat)', value: 'suspension' }
        ]
      };
    }

    if (this.currentStep === 'choose_category') {
      this.answers.category = userInput;
      
      if (userInput === 'engine') {
        this.currentStep = 'engine_symptom';
        return {
          text: 'Pilih gejala spesifik pada **Mesin & Performa** motor Anda:',
          options: [
            { text: 'Motor susah dinyalakan (mesin dingin / pagi hari)', value: 'hard_start' },
            { text: 'Motor tersendat-sendat (brebet) atau loyo saat digas', value: 'brebet' },
            { text: 'Knalpot mengeluarkan asap tidak normal', value: 'smoke' },
            { text: 'Terdengar suara kasar/aneh dari arah mesin', value: 'noise' }
          ]
        };
      }

      if (userInput === 'brakes') {
        this.currentStep = 'brakes_symptom';
        return {
          text: 'Pilih gejala spesifik pada **Sistem Pengereman**:',
          options: [
            { text: 'Suara gesekan kasar / besi berdecit saat ngerem', value: 'grinding' },
            { text: 'Rem terasa lembek / tuas amblas (rem kurang pakem / blong)', value: 'soft' }
          ]
        };
      }

      if (userInput === 'electrical') {
        this.currentStep = 'result';
        this.answers.resultKey = 'electrical_dead_battery';
        return this.generateReport('electrical_dead_battery');
      }

      if (userInput === 'suspension') {
        this.currentStep = 'result';
        this.answers.resultKey = 'suspension_wobbly_ride';
        return this.generateReport('suspension_wobbly_ride');
      }
    }

    // --- SUB-CATEGORIES ---

    if (this.currentStep === 'engine_symptom') {
      this.answers.engine_symptom = userInput;

      if (userInput === 'hard_start') {
        this.currentStep = 'engine_hard_start_detail';
        return {
          text: 'Apakah motor bisa dinyalakan menggunakan **kick starter (selahan kaki)**?',
          options: [
            { text: 'Bisa, hanya starter tangan (tombol) saja yang mati/lemah', value: 'yes_kick' },
            { text: 'Tidak bisa sama sekali, diselah pun tetap mogok/keras', value: 'no_kick' }
          ]
        };
      }

      if (userInput === 'brebet') {
        this.currentStep = 'engine_brebet_detail';
        return {
          text: 'Kapan motor Anda mulai terasa brebet/loyo?',
          options: [
            { text: 'Terutama saat ditarik gas tinggi atau terus-menerus', value: 'filter' },
            { text: 'Saat stasioner/langsam tidak stabil, kadang langsung mati mendadak', value: 'fuel' }
          ]
        };
      }

      if (userInput === 'smoke') {
        this.currentStep = 'engine_smoke_detail';
        return {
          text: 'Apa warna asap yang keluar dari knalpot motor Anda?',
          options: [
            { text: 'Asap putih tebal dan wangi oli terbakar', value: 'white' },
            { text: 'Asap hitam pekat berbau bensin mentah', value: 'black' }
          ]
        };
      }

      if (userInput === 'noise') {
        if (this.answers.type === 'matic') {
          this.currentStep = 'engine_noise_detail_matic';
          return {
            text: 'Dari bagian mana suara kasar tersebut dominan terdengar?',
            options: [
              { text: 'Bagian tengah mesin / kepala silinder (bunyi ketukan tik-tik)', value: 'cylinder' },
              { text: 'Bagian samping kiri belakang / area CVT (bunyi kretek-kretek/dengung)', value: 'cvt' }
            ]
          };
        } else {
          this.currentStep = 'result';
          this.answers.resultKey = 'engine_noise_knocking';
          return this.generateReport('engine_noise_knocking');
        }
      }
    }

    // --- DEPTH 3 AND RESULTS ---

    if (this.currentStep === 'engine_hard_start_detail') {
      this.currentStep = 'result';
      const key = (userInput === 'yes_kick') ? 'engine_hard_start_battery' : 'engine_hard_start_spark_plug';
      this.answers.resultKey = key;
      return this.generateReport(key);
    }

    if (this.currentStep === 'engine_brebet_detail') {
      this.currentStep = 'result';
      const key = (userInput === 'filter') ? 'engine_brebet_clogged_filter' : 'engine_brebet_fuel_system';
      this.answers.resultKey = key;
      return this.generateReport(key);
    }

    if (this.currentStep === 'engine_smoke_detail') {
      this.currentStep = 'result';
      const key = (userInput === 'white') ? 'engine_exhaust_white_smoke' : 'engine_exhaust_black_smoke';
      this.answers.resultKey = key;
      return this.generateReport(key);
    }

    if (this.currentStep === 'engine_noise_detail_matic') {
      this.currentStep = 'result';
      const key = (userInput === 'cylinder') ? 'engine_noise_knocking' : 'engine_cvt_noise_matic';
      this.answers.resultKey = key;
      return this.generateReport(key);
    }

    if (this.currentStep === 'brakes_symptom') {
      this.currentStep = 'result';
      const key = (userInput === 'grinding') ? 'brake_noise_grinding' : 'brake_soft_spongy';
      this.answers.resultKey = key;
      return this.generateReport(key);
    }

    // Default Fallback
    this.reset();
    return this.getNextPrompt();
  }

  // Generates the final diagnosis report payload
  generateReport(key) {
    const data = DIAGNOSTIC_DATABASE[key];
    if (!data) {
      return {
        text: 'Maaf, sistem tidak dapat menentukan diagnosis yang spesifik untuk gejala ini. Silakan konsultasikan langsung dengan mekanik profesional.',
        options: [{ text: 'Mulai Diagnosis Ulang', value: 'restart' }]
      };
    }

    // Render HTML content for the report card
    let severityClass = '';
    let severityBadge = '';
    
    if (data.severity === 'hijau') {
      severityClass = 'badge-success';
      severityBadge = 'Rendah (Aman Berkendara)';
    } else if (data.severity === 'kuning') {
      severityClass = 'badge-warning';
      severityBadge = 'Sedang (Perlu Perhatian)';
    } else if (data.severity === 'merah') {
      severityClass = 'badge-danger';
      severityBadge = 'Tinggi (Bahaya / Jangan Dikendarai)';
    }

    let causesList = data.causes.map(c => `<li>${c}</li>`).join('');
    let solutionsList = data.solutions.map(s => `<li>${s}</li>`).join('');

    const htmlText = `
      <div class="diagnosis-report-card severity-${data.severity}">
        <div class="report-header">
          <span class="report-badge ${severityClass}">Tingkat Keparahan: ${severityBadge}</span>
          <h3 class="report-title">${data.title}</h3>
          <p class="report-desc">${data.description}</p>
        </div>
        <div class="report-body">
          <div class="report-section">
            <h4><i class="lucide-alert-triangle"></i> Kemungkinan Penyebab (${data.probability})</h4>
            <ul>${causesList}</ul>
          </div>
          <div class="report-section">
            <h4><i class="lucide-wrench"></i> Panduan Solusi Mandiri (DIY)</h4>
            <ol>${solutionsList}</ol>
          </div>
          <div class="report-section inline-stats">
            <div>
              <strong>Tingkat Kesulitan:</strong>
              <span>${data.difficulty}</span>
            </div>
            <div>
              <strong>Estimasi Biaya Part:</strong>
              <span>${data.estimatedCost}</span>
            </div>
          </div>
          <div class="report-footer">
            <strong>Rekomendasi Tindakan:</strong>
            <p>${data.actionRequired}</p>
          </div>
        </div>
      </div>
      <br>
      Diagnosis selesai! Apakah Anda ingin menyimpan diagnosis ini ke riwayat atau melakukan diagnosis lain?
    `;

    return {
      text: htmlText,
      isFinal: true,
      reportData: {
        title: data.title,
        severity: data.severity,
        date: new Date().toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' })
      },
      options: [
        { text: 'Simpan Diagnosis ke Riwayat', value: 'save_report' },
        { text: 'Mulai Diagnosis Baru', value: 'restart' }
      ]
    };
  }
}

// Export for app.js
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { MotoCareDiagnostics, DIAGNOSTIC_DATABASE };
} else {
  window.MotoCareDiagnostics = MotoCareDiagnostics;
}
