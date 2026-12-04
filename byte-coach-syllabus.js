/* Official qualification links and Byte Club topic navigation. Public metadata only.
   Curriculum-aware guidance; not a copy of the awarding bodies' specifications. */
window.BYTE_COACH_SYLLABUS = Object.freeze({
  "GCSE Edexcel": {
    code:"1CP2", short:"Pearson Edexcel GCSE", specUrl:"https://qualifications.pearson.com/en/qualifications/edexcel-gcses/computer-science-2020.html",
    topics:[
      ["1","Computational thinking","Topic 1"],
      ["2","Data","Topic 2"],
      ["3","Computers","Topic 3"],
      ["4","Networks","Topic 4"],
      ["5","Issues and impact","Topic 5"],
      ["6","Problem solving with programming","Topic 6 · Python practical"]
    ]
  },
  "GCSE OCR": {
    code:"J277", short:"OCR GCSE", specUrl:"https://www.ocr.org.uk/qualifications/gcse/computer-science-j277-from-2020/",
    topics:[
      ["11","Systems architecture","1.1"],["12","Memory and storage","1.2"],
      ["13","Networks, connections and protocols","1.3"],["14","Network security","1.4"],
      ["15","Systems software","1.5"],["16","Impacts of digital technology","1.6"],
      ["21","Algorithms","2.1"],["22","Programming fundamentals","2.2"],
      ["23","Producing robust programs","2.3"],["24","Boolean logic","2.4"],
      ["25","Programming languages and IDEs","2.5"]
    ]
  },
  "GCSE AQA": {
    code:"8525", short:"AQA GCSE · first exams 2027", specUrl:"https://www.aqa.org.uk/subjects/computer-science/gcse/computer-science-8525/specification/subject-content",
    topics:[
      ["1","Fundamentals of algorithms","3.1"],["2","Programming","3.2"],
      ["3","Fundamentals of data representation","3.3"],["4","Computer systems","3.4"],
      ["5","Fundamentals of computer networks","3.5"],["6","Cyber security","3.6"],
      ["7","Relational databases and SQL","3.7"],["8","Ethical, legal and environmental impacts","3.8"]
    ]
  },
  "OCR A Level": {
    code:"H446", short:"OCR A Level", specUrl:"https://www.ocr.org.uk/qualifications/as-and-a-level/computer-science-h046-h446-from-2015/",
    topics:[
      ["0","Processor architecture","1.1.1"],["1","Input, output and storage","1.1.2–1.1.3"],
      ["2","Systems software","1.2.1"],["3","Software development","1.2.2–1.2.4"],
      ["4","Exchanging data","1.3"],["5","Data representation","1.4.1"],
      ["6","Data structures","1.4.2"],["7","Legal, moral and ethical issues","1.5"],
      ["8","Computational thinking","2.1"],["9","Programming techniques","2.2"],
      ["10","Algorithms and complexity","2.3"],["11","Problem solving and programming","2.2–2.3"]
    ]
  }
});
window.ByteCoachTopics = {
  topic(course,id) {
    const obj=window.BYTE_COACH_SYLLABUS[course];
    return obj?.topics.find(t=>t[0]===String(id))||null;
  },
  moduleLink(course,id) {
    if(course==="OCR A Level")return "a-level.html?unit="+encodeURIComponent(id);
    const route={"GCSE Edexcel":"edexcel","GCSE OCR":"ocr","GCSE AQA":"aqa"}[course];
    return route ? "gcse.html#"+route+"/"+id+"/learn" : "gcse.html";
  },
  getCourseTopics(course) {
    return window.BYTE_COACH_SYLLABUS[course]?.topics||[];
  }
};
