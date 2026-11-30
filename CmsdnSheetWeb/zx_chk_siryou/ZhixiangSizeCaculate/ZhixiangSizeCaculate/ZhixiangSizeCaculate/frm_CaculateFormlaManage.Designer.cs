namespace ZhixiangSizeCaculate
{
    partial class frm_CaculateFormlaManage
    {
        /// <summary>
        /// Required designer variable.
        /// </summary>
        private System.ComponentModel.IContainer components = null;

        /// <summary>
        /// Clean up any resources being used.
        /// </summary>
        /// <param name="disposing">true if managed resources should be disposed; otherwise, false.</param>
        protected override void Dispose(bool disposing)
        {
            if (disposing && (components != null))
            {
                components.Dispose();
            }
            base.Dispose(disposing);
        }

        #region Windows Form Designer generated code

        /// <summary>
        /// Required method for Designer support - do not modify
        /// the contents of this method with the code editor.
        /// </summary>
        private void InitializeComponent()
        {
            this.panel2 = new System.Windows.Forms.Panel();
            this.dgv = new System.Windows.Forms.DataGridView();
            this.Colxingfan = new System.Windows.Forms.DataGridViewTextBoxColumn();
            this.Colsapxingfan = new System.Windows.Forms.DataGridViewTextBoxColumn();
            this.ColsizeType = new System.Windows.Forms.DataGridViewTextBoxColumn();
            this.ColcaculateIndexNo = new System.Windows.Forms.DataGridViewTextBoxColumn();
            this.ColcaculateCondition = new System.Windows.Forms.DataGridViewTextBoxColumn();
            this.ColCaculateFormlua = new System.Windows.Forms.DataGridViewTextBoxColumn();
            this.ColupdateDate = new System.Windows.Forms.DataGridViewTextBoxColumn();
            this.ColdeleteFlag = new System.Windows.Forms.DataGridViewTextBoxColumn();
            this.label1 = new System.Windows.Forms.Label();
            this.txt_Xingfan = new System.Windows.Forms.TextBox();
            this.btn_Search = new System.Windows.Forms.Button();
            this.lbl_Infor = new System.Windows.Forms.Label();
            this.btn_NewSizeCa = new System.Windows.Forms.Button();
            this.panel2.SuspendLayout();
            ((System.ComponentModel.ISupportInitialize)(this.dgv)).BeginInit();
            this.SuspendLayout();
            // 
            // panel2
            // 
            this.panel2.Anchor = ((System.Windows.Forms.AnchorStyles)((((System.Windows.Forms.AnchorStyles.Top | System.Windows.Forms.AnchorStyles.Bottom) 
            | System.Windows.Forms.AnchorStyles.Left) 
            | System.Windows.Forms.AnchorStyles.Right)));
            this.panel2.Controls.Add(this.dgv);
            this.panel2.Location = new System.Drawing.Point(4, 92);
            this.panel2.Name = "panel2";
            this.panel2.Size = new System.Drawing.Size(1224, 536);
            this.panel2.TabIndex = 0;
            // 
            // dgv
            // 
            this.dgv.AllowUserToAddRows = false;
            this.dgv.AllowUserToDeleteRows = false;
            this.dgv.AutoSizeColumnsMode = System.Windows.Forms.DataGridViewAutoSizeColumnsMode.AllCells;
            this.dgv.ColumnHeadersHeightSizeMode = System.Windows.Forms.DataGridViewColumnHeadersHeightSizeMode.AutoSize;
            this.dgv.Columns.AddRange(new System.Windows.Forms.DataGridViewColumn[] {
            this.Colxingfan,
            this.Colsapxingfan,
            this.ColsizeType,
            this.ColcaculateIndexNo,
            this.ColcaculateCondition,
            this.ColCaculateFormlua,
            this.ColupdateDate,
            this.ColdeleteFlag});
            this.dgv.Dock = System.Windows.Forms.DockStyle.Fill;
            this.dgv.Location = new System.Drawing.Point(0, 0);
            this.dgv.Name = "dgv";
            this.dgv.RowHeadersWidth = 10;
            this.dgv.SelectionMode = System.Windows.Forms.DataGridViewSelectionMode.FullRowSelect;
            this.dgv.Size = new System.Drawing.Size(1224, 536);
            this.dgv.TabIndex = 0;
            this.dgv.CellClick += new System.Windows.Forms.DataGridViewCellEventHandler(this.dgv_CellClick);
            this.dgv.CellDoubleClick += new System.Windows.Forms.DataGridViewCellEventHandler(this.dgv_CellDoubleClick);
            // 
            // Colxingfan
            // 
            this.Colxingfan.DataPropertyName = "xingfan";
            this.Colxingfan.HeaderText = "纸箱";
            this.Colxingfan.Name = "Colxingfan";
            this.Colxingfan.Width = 60;
            // 
            // Colsapxingfan
            // 
            this.Colsapxingfan.DataPropertyName = "sapxingfan";
            this.Colsapxingfan.HeaderText = "纸箱SAP";
            this.Colsapxingfan.Name = "Colsapxingfan";
            this.Colsapxingfan.Width = 85;
            // 
            // ColsizeType
            // 
            this.ColsizeType.DataPropertyName = "sizeType";
            this.ColsizeType.HeaderText = "尺寸类型";
            this.ColsizeType.Name = "ColsizeType";
            this.ColsizeType.Width = 86;
            // 
            // ColcaculateIndexNo
            // 
            this.ColcaculateIndexNo.DataPropertyName = "caculateIndexNo";
            this.ColcaculateIndexNo.HeaderText = "序号";
            this.ColcaculateIndexNo.Name = "ColcaculateIndexNo";
            this.ColcaculateIndexNo.Width = 60;
            // 
            // ColcaculateCondition
            // 
            this.ColcaculateCondition.DataPropertyName = "caculateCondition";
            this.ColcaculateCondition.HeaderText = "条件";
            this.ColcaculateCondition.Name = "ColcaculateCondition";
            this.ColcaculateCondition.Width = 60;
            // 
            // ColCaculateFormlua
            // 
            this.ColCaculateFormlua.DataPropertyName = "CaculateFormlua";
            this.ColCaculateFormlua.HeaderText = "计算公式";
            this.ColCaculateFormlua.Name = "ColCaculateFormlua";
            this.ColCaculateFormlua.Width = 86;
            // 
            // ColupdateDate
            // 
            this.ColupdateDate.DataPropertyName = "updateDate";
            this.ColupdateDate.HeaderText = "更新日期";
            this.ColupdateDate.Name = "ColupdateDate";
            this.ColupdateDate.Width = 86;
            // 
            // ColdeleteFlag
            // 
            this.ColdeleteFlag.DataPropertyName = "deleteFlag";
            this.ColdeleteFlag.HeaderText = "Column8";
            this.ColdeleteFlag.Name = "ColdeleteFlag";
            this.ColdeleteFlag.Visible = false;
            this.ColdeleteFlag.Width = 90;
            // 
            // label1
            // 
            this.label1.AutoSize = true;
            this.label1.Location = new System.Drawing.Point(27, 28);
            this.label1.Name = "label1";
            this.label1.Size = new System.Drawing.Size(35, 19);
            this.label1.TabIndex = 1;
            this.label1.Text = "纸箱";
            // 
            // txt_Xingfan
            // 
            this.txt_Xingfan.Location = new System.Drawing.Point(68, 25);
            this.txt_Xingfan.Name = "txt_Xingfan";
            this.txt_Xingfan.Size = new System.Drawing.Size(185, 25);
            this.txt_Xingfan.TabIndex = 2;
            // 
            // btn_Search
            // 
            this.btn_Search.Location = new System.Drawing.Point(292, 21);
            this.btn_Search.Name = "btn_Search";
            this.btn_Search.Size = new System.Drawing.Size(75, 32);
            this.btn_Search.TabIndex = 3;
            this.btn_Search.Text = "检索";
            this.btn_Search.UseVisualStyleBackColor = true;
            this.btn_Search.Click += new System.EventHandler(this.btn_Search_Click);
            // 
            // lbl_Infor
            // 
            this.lbl_Infor.AutoSize = true;
            this.lbl_Infor.Font = new System.Drawing.Font("微软雅黑", 8.25F, System.Drawing.FontStyle.Italic, System.Drawing.GraphicsUnit.Point, ((byte)(134)));
            this.lbl_Infor.Location = new System.Drawing.Point(12, 70);
            this.lbl_Infor.Name = "lbl_Infor";
            this.lbl_Infor.Size = new System.Drawing.Size(39, 16);
            this.lbl_Infor.TabIndex = 4;
            this.lbl_Infor.Text = "label2";
            // 
            // btn_NewSizeCa
            // 
            this.btn_NewSizeCa.Location = new System.Drawing.Point(415, 21);
            this.btn_NewSizeCa.Name = "btn_NewSizeCa";
            this.btn_NewSizeCa.Size = new System.Drawing.Size(75, 32);
            this.btn_NewSizeCa.TabIndex = 3;
            this.btn_NewSizeCa.Text = "新规条件";
            this.btn_NewSizeCa.UseVisualStyleBackColor = true;
            this.btn_NewSizeCa.Click += new System.EventHandler(this.btn_NewSizeCa_Click);
            // 
            // frm_CaculateFormlaManage
            // 
            this.AutoScaleDimensions = new System.Drawing.SizeF(8F, 19F);
            this.AutoScaleMode = System.Windows.Forms.AutoScaleMode.Font;
            this.BackColor = System.Drawing.Color.White;
            this.ClientSize = new System.Drawing.Size(1230, 633);
            this.Controls.Add(this.lbl_Infor);
            this.Controls.Add(this.btn_NewSizeCa);
            this.Controls.Add(this.btn_Search);
            this.Controls.Add(this.txt_Xingfan);
            this.Controls.Add(this.label1);
            this.Controls.Add(this.panel2);
            this.Font = new System.Drawing.Font("微软雅黑", 9.75F, System.Drawing.FontStyle.Regular, System.Drawing.GraphicsUnit.Point, ((byte)(0)));
            this.Margin = new System.Windows.Forms.Padding(4);
            this.Name = "frm_CaculateFormlaManage";
            this.Text = "公式维护";
            this.Load += new System.EventHandler(this.frm_CaculateFormlaManage_Load);
            this.panel2.ResumeLayout(false);
            ((System.ComponentModel.ISupportInitialize)(this.dgv)).EndInit();
            this.ResumeLayout(false);
            this.PerformLayout();

        }

        #endregion
        private System.Windows.Forms.Panel panel2;
        private System.Windows.Forms.DataGridView dgv;
        private System.Windows.Forms.DataGridViewTextBoxColumn Colxingfan;
        private System.Windows.Forms.DataGridViewTextBoxColumn Colsapxingfan;
        private System.Windows.Forms.DataGridViewTextBoxColumn ColsizeType;
        private System.Windows.Forms.DataGridViewTextBoxColumn ColcaculateIndexNo;
        private System.Windows.Forms.DataGridViewTextBoxColumn ColcaculateCondition;
        private System.Windows.Forms.DataGridViewTextBoxColumn ColCaculateFormlua;
        private System.Windows.Forms.DataGridViewTextBoxColumn ColupdateDate;
        private System.Windows.Forms.DataGridViewTextBoxColumn ColdeleteFlag;
        private System.Windows.Forms.Label label1;
        private System.Windows.Forms.TextBox txt_Xingfan;
        private System.Windows.Forms.Button btn_Search;
        private System.Windows.Forms.Label lbl_Infor;
        private System.Windows.Forms.Button btn_NewSizeCa;
    }
}