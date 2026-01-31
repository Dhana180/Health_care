let charts=[];
let revenueData=[], patientData=[];

Promise.all([
  fetch("Revenue_data (1).json").then(r=>r.json()),
  fetch("patient_data.json").then(r=>r.json())
]).then(([rev, pat])=>{
  revenueData=rev;
  patientData=pat;
  initFilters();
  updateDashboard();
});

function initFilters(){
  yearSelect.innerHTML='<option value="all">All Years</option>';
  monthSelect.innerHTML='<option value="all">All Months</option>';
  daySelect.innerHTML='<option value="all">All Days</option>';

  [...new Set(revenueData.map(r=>new Date(r.date).getFullYear()))]
    .sort().forEach(y=>yearSelect.innerHTML+=`<option>${y}</option>`);

  ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"]
    .forEach((m,i)=>monthSelect.innerHTML+=`<option value="${i}">${m}</option>`);

  for(let d=1;d<=31;d++) daySelect.innerHTML+=`<option>${d}</option>`;

  yearSelect.onchange=monthSelect.onchange=daySelect.onchange=updateDashboard;
}

function filterData(data){
  return data.filter(r=>{
    const d=new Date(r.date);
    return (
      (yearSelect.value==="all"||d.getFullYear()==yearSelect.value) &&
      (monthSelect.value==="all"||d.getMonth()==monthSelect.value) &&
      (daySelect.value==="all"||d.getDate()==daySelect.value)
    );
  });
}

function updateDashboard(){
  charts.forEach(c=>c.destroy());
  charts=[];

  const rev=filterData(revenueData);
  const pat=filterData(patientData);

  totalBill.innerText = rev.reduce((s,r)=>s+(r.hospital_bill||0),0).toFixed(2);
  totalPaid.innerText = rev.reduce((s,r)=>s+(r.revenue_amount||0),0).toFixed(2);
  doctorPayout.innerText = rev.reduce((s,r)=>s+(r.payout_to_doctor||0),0).toFixed(2);

 /* LOSS MONEY BY SERVICE TYPE (COUNT BY CATEGORY) */

const serviceCount = {
  "Follow-up": 0,
  "Consultation": 0,
  "Surgery": 0,
  "Lab test": 0
};

rev.forEach(r => {
  const cat = (r.category || "").toLowerCase();

  if (cat.includes("follow")) serviceCount["Follow-up"]++;
  else if (cat.includes("consult")) serviceCount["Consultation"]++;
  else if (cat.includes("surgery")) serviceCount["Surgery"]++;
  else if (cat.includes("lab")) serviceCount["Lab test"]++;
});

charts.push(new Chart(lossChart, {
  type: "bar",
  data: {
    labels: Object.keys(serviceCount),
    datasets: [{
      label: "Number of Cases",
      data: Object.values(serviceCount),
      backgroundColor: [
        "#3b82f6",
        "#22c55e",
        "#ef4444",
        "#f59e0b"
      ],
      barThickness: 30,
      categoryPercentage: 0.7,
      barPercentage: 0.6
    }]
  },
  options: {
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: ctx => `Count: ${ctx.raw}`
        }
      }
    },
    scales: {
      x: {
        ticks: {
          font: { size: 12, weight: "bold" }
        },
        grid: { display: false }
      },
     y: {
  beginAtZero: true,
  max: 30000,          // 👈 Y-axis up to 50,000
  ticks: {
    stepSize: 5000     // 👈 clean intervals (0, 5k, 10k, ...)
  },
  grid: {
    color: "rgba(0,0,0,0.1)"
  }
}
    }
  }
}));
  /* YEAR CHART */
  const yearMap={};
  rev.forEach(r=>{
    const y=new Date(r.date).getFullYear();
    yearMap[y]=yearMap[y]||{b:0,p:0};
    yearMap[y].b+=r.hospital_bill||0;
    yearMap[y].p+=r.revenue_amount||0;
  });

  charts.push(new Chart(yearChart,{
    type:"bar",
    data:{
      labels:Object.keys(yearMap),
      datasets:[
        {label:"Hospital Bill",data:Object.values(yearMap).map(v=>v.b),backgroundColor:"#22c55e"},
        {label:"Paid Amount",data:Object.values(yearMap).map(v=>v.p),backgroundColor:"#ef4444"}
      ]
    }
  }));

  /* MONTH CHART */
  const months=Array(12).fill(0).map(()=>({b:0,p:0}));
  rev.forEach(r=>{
    const m=new Date(r.date).getMonth();
    months[m].b+=r.hospital_bill||0;
    months[m].p+=r.revenue_amount||0;
  });

  charts.push(new Chart(monthChart,{
    type:"line",
    data:{
      labels:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"],
      datasets:[
        {label:"Hospital Bill",data:months.map(v=>v.b),borderColor:"#f59e0b"},
        {label:"Paid Amount",data:months.map(v=>v.p),borderColor:"#ef4444"}
      ]
    }
  }));

  /* STATUS PIE */
  const status={};
  rev.forEach(r=>status[r.payment_status]=(status[r.payment_status]||0)+1);
  charts.push(new Chart(statusPie,{
    type:"pie",
    data:{labels:Object.keys(status),datasets:[{data:Object.values(status)}]}
  }));

  /* TOP DOCTORS */
  doctorTable.innerHTML="";
  const doc={};
  rev.forEach(r=>doc[r.Doctor_id]=(doc[r.Doctor_id]||0)+r.payout_to_doctor);
  Object.entries(doc).sort((a,b)=>b[1]-a[1]).slice(0,50)
    .forEach(d=>doctorTable.innerHTML+=`<tr><td>${d[0]}</td><td>${d[1].toFixed(2)}</td></tr>`);

  /* PATIENT PAYMENT BEHAVIOR */
  patientTable.innerHTML="";
  const patientMap={};

  rev.forEach(r=>{
    const pid=r.patient_id;
    if(!patientMap[pid]){
      const pInfo=patientData.find(p=>p.patient_id===pid)||{};
      patientMap[pid]={id:pid,name:pInfo.patient_name||"-",bill:0,paid:0,balance:0,status:"Paid"};
    }
    patientMap[pid].bill+=r.hospital_bill||0;
    patientMap[pid].paid+=r.revenue_amount||0;
    patientMap[pid].balance+=r.balance_amount||0;
    if(r.payment_status!=="Paid") patientMap[pid].status="Pending";
  });

  Object.values(patientMap).slice(0,50).forEach(p=>{
    patientTable.innerHTML+=`
      <tr>
        <td>${p.id}</td>
        <td>${p.name}</td>
        <td>${p.bill.toFixed(2)}</td>
        <td>${p.paid.toFixed(2)}</td>
        <td>${p.balance.toFixed(2)}</td>
        <td>${p.status}</td>
      </tr>`;
  });

  /* 🔥 HOSPITAL REVENUE GLOW – DISPLAY FIXED */

  /* HOSPITAL REVENUE GLOW BY PAYMENT METHOD & SETTLEMENT STATUS */

const methods = ["Insurance", "Corporate", "Cash/Card/UPI",  "Bank"];

const revenueMatrix = {
  Paid:     [0,  0, 0, 0],
  Pending:  [0,  0, 0, 0],
  Failed:   [0,  0, 0, 0]
};

rev.forEach(r => {
  const bill = r.hospital_bill || 0;
  const status = r.payment_status;
  const method = (r.payment_method || "").toLowerCase();

  let idx = -1;
  if (method.includes("insurance")) idx = 0;
  else if (method.includes("corporate")) idx = 1;
  else if (method.includes("cash") || method.includes("card") || method.includes("upi")) idx = 2;
  else if (method.includes("patient")) idx = 3;
  else if (method.includes("bank")) idx = 4;

  if (idx !== -1 && revenueMatrix[status]) {
    revenueMatrix[status][idx] += bill;
  }
});

charts.push(new Chart(paidServiceChart, {
  type: "bar",
  data: {
    labels: methods,
    datasets: [
      {
        label: "Paid",
        data: revenueMatrix.Paid,
        backgroundColor: "#22c55e",
        barThickness: 22
      },
      {
        label: "Pending",
        data: revenueMatrix.Pending,
        backgroundColor: "#facc15",
        barThickness: 22
      },
      {
        label: "Failed",
        data: revenueMatrix.Failed,
        backgroundColor: "#ef4444",
        barThickness: 22
      }
    ]
  },
options: {
  responsive: true,
  maintainAspectRatio: false,

  interaction: {
    mode: "index",     // 👈 IMPORTANT
    intersect: false   // 👈 IMPORTANT
  },

  plugins: {
    legend: {
      position: "bottom",
      labels: {
        font: { size: 13, weight: "bold" }
      }
    },
    tooltip: {
      enabled: true,
      callbacks: {
        title: function(ctx) {
          return ctx[0].label; // Insurance / Corporate etc
        },
        label: function(ctx) {
          return `${ctx.dataset.label}: ₹${ctx.raw.toLocaleString()}`;
        }
      }
    }
  },

  scales: {
    x: {
      stacked: false,
      grid: { display: false },
      ticks: {
        font: { size: 13, weight: "bold" }
      }
    },
    y: {
      stacked: false,
      beginAtZero: true,
      ticks: {
        callback: v => `₹${v.toLocaleString()}`
      },
      grid: {
        color: "rgba(0,0,0,0.1)"
      }
    }
  }
}
}));

  /* PAYMENT REASON DISTRIBUTION */

const paymentReasonCount = {
  "Payment Success": 0,
  "Patient has not initiated payment": 0,
  "Bank or payment gateway failure": 0,
  "Insurance claim under processing": 0,
  "Insurance claim rejected": 0
};

rev.forEach(r => {
  const reason = (r.payment_reason || "").toLowerCase();

  if (reason.includes("success")) {
    paymentReasonCount["Payment Success"]++;
  }
  else if (reason.includes("not initiated")) {
    paymentReasonCount["Patient has not initiated payment"]++;
  }
  else if (reason.includes("bank") || reason.includes("gateway")) {
    paymentReasonCount["Bank or payment gateway failure"]++;
  }
  else if (reason.includes("under processing")) {
    paymentReasonCount["Insurance claim under processing"]++;
  }
  else if (reason.includes("rejected")) {
    paymentReasonCount["Insurance claim rejected"]++;
  }
});

charts.push(new Chart(lossServiceChart, {
  type: "bar",
  data: {
    labels: [
      "Payment Success",
      "Patient has not initiated payment",
      "Bank or payment gateway failure",
      "Insurance claim under processing",
      "Insurance claim rejected"
    ],
    datasets: [{
      label: "Number of Transactions",
      data: Object.values(paymentReasonCount),
      backgroundColor: [
        "#22c55e",
        "#facc15",
        "#ef4444",
        "#3b82f6",
        "#a855f7"
      ],
      barThickness: 22
    }]
  },
  options: {
    responsive: true,
    maintainAspectRatio: false,

    // 🔥 KEY FIX
    indexAxis: "y",   // 👈 MAKES IT HORIZONTAL

    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: ctx => `Count: ${ctx.raw}`
        }
      }
    },

    scales: {
      x: {
        beginAtZero: true,
        ticks: {
          stepSize: 1000
        },
        grid: {
          color: "rgba(0,0,0,0.1)"
        }
      },
      y: {
        ticks: {
          font: {
            size: 12,
            weight: "bold"
          },
          padding: 8   // 👈 space between labels
        },
        grid: {
          display: false
        }
      }
    }
  }
}));
}