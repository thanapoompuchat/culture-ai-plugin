// 📄 filename: code.ts

// ตั้งค่าขนาดหน้าต่าง Plugin ให้พอดีกับ Design ใหม่
figma.showUI(__html__, { width: 450, height: 700, themeColors: true });

// ฟังก์ชันหลักสำหรับรับข้อความจาก UI (ui.html)
figma.ui.onmessage = async (msg) => {
  console.log("🛠️ Figma received command:", msg.type);

  // ==================================================================
  // 1. ส่วนวิเคราะห์ภาพ (IMAGE EXTRACTION)
  // ==================================================================
  if (msg.type === 'EXTRACT_IMAGE') {
    
    // ดึงสิ่งที่ User เลือกอยู่ปัจจุบัน
    const selection = figma.currentPage.selection;

    // ถ้าไม่ได้เลือกอะไรเลย
    if (selection.length === 0) {
      figma.notify("❌ Please select a Frame to scan first!");
      figma.ui.postMessage({ type: 'NO_SELECTION' });
      return;
    }

    const node = selection[0];
    
    // ตรวจสอบประเภท Layer ว่า Export เป็นภาพได้ไหม
    // รองรับ Frame, Group, Component, Instance, Section
    if (
        node.type !== 'FRAME' && 
        node.type !== 'GROUP' && 
        node.type !== 'COMPONENT' && 
        node.type !== 'INSTANCE' &&
        node.type !== 'SECTION'
    ) {
        figma.notify("❌ Please select a Frame, Group, or Component only");
        figma.ui.postMessage({ type: 'ERROR_TYPE' });
        return;
    }

    try {
      figma.notify("⏳ Scanning UI Context...");
      
      // สั่ง Export Layer นั้นออกมาเป็น PNG (Bytes)
      // ใช้ scale: 2 เพื่อให้ภาพชัดขึ้นสำหรับ AI
      const bytes = await node.exportAsync({
        format: 'PNG',
        constraint: { type: 'SCALE', value: 1.5 } 
      });

      console.log("✅ Image Exported (" + bytes.length + " bytes)");
      
      // ส่งข้อมูลรูปภาพ (Bytes) กลับไปให้ ui.html
      figma.ui.postMessage({ type: 'IMAGE_EXTRACTED', bytes: bytes });

    } catch (error) {
      console.error("Export Error:", error);
      figma.notify("❌ Error processing image");
      figma.ui.postMessage({ type: 'ERROR_EXPORT' });
    }
  }

  // ==================================================================
  // 2. ส่วนจัดการ HISTORY (Client Storage)
  // ==================================================================
  
  // 2.1 บันทึก History ลงในเครื่อง User (ถาวร)
  else if (msg.type === 'SAVE_HISTORY') {
    try {
        // msg.payload คือ JSON String ที่ส่งมาจาก UI
        // เราเก็บลง key ชื่อ 'cai_history_v2'
        await figma.clientStorage.setAsync('cai_history_v2', msg.payload);
        // figma.notify("✅ Analysis saved to history");
    } catch (err) {
        console.error("Save History Failed:", err);
    }
  }
  
  // 2.2 ดึง History เก่าออกมา (ตอน Login)
  else if (msg.type === 'GET_HISTORY') {
    try {
        // ไปอ่านข้อมูลจาก Storage
        const historyData = await figma.clientStorage.getAsync('cai_history_v2');
        
        // ส่งกลับไปให้ UI แสดงผล
        figma.ui.postMessage({ 
            type: 'HISTORY_LOADED', 
            payload: historyData 
        });
        console.log("📂 History loaded sent to UI");
    } catch (err) {
        console.error("Get History Failed:", err);
    }
  }

  // 2.3 ล้าง History ทั้งหมด
  else if (msg.type === 'CLEAR_HISTORY') {
    try {
        await figma.clientStorage.deleteAsync('cai_history_v2');
        figma.notify("🗑️ History cleared");
    } catch (err) {
        console.error("Clear History Failed:", err);
    }
  }

  // ==================================================================
  // 3. ส่วนเสริมอื่นๆ (เผื่ออนาคต)
  // ==================================================================
  else if (msg.type === 'create-design') {
    // (โค้ดเก่าของคุณ เก็บไว้เผื่อใช้ แต่ UI ปัจจุบันไม่ได้เรียกใช้ส่วนนี้แล้ว)
    try {
      const node = figma.createNodeFromSvg(msg.svg);
      node.x = figma.viewport.center.x;
      node.y = figma.viewport.center.y;
      figma.currentPage.selection = [node];
      figma.viewport.scrollAndZoomIntoView([node]);
      figma.notify("✅ Generated Successfully!");
    } catch (err) {
      console.error(err);
      figma.notify("❌ Invalid SVG");
    }
  }

};