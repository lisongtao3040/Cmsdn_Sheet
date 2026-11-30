SELECT 
	a.make_no 
	,a.shunwei	
	,a.xingfan	
	,a.sakusei_date
	,a.suu
	,b.[ding_suu]	--需要检查丁数是0 ，那么不让
	,cast(a.[suu] as int)/ b.[ding_suu] AS zb_suu
	,'' hbsc --未做成
	,b.[xiangxing]
	,b.q_w
	,b.q_l
	,a.xingfan as sap_cd --b.sap_cd
	,b.[gnfm_kbn] as shengchan_pj
	,b.y_w
	,b.y_l
	,a.dh	
	,a.dw
	,b.h
	,b.w
	,b.l
	,b.line
	,a.line_no	
	,isnull(a.sakusei_date,'') plan_sc_date --GetSCRI(E18) 需要令写 空白
	,b.t
	,'' mark

--GetLaihuori  Weekday(Split(inV, " ")(0), 2) = 1，那么 -4天  如果周2减掉4天，其他剪掉两天
--AddValueFromF27

FROM      [m_plan_sap]   a
LEFT JOIN [m_data_cn_jp] b
ON a.xingfan = b.sap_cd

ORDER BY 
	 a.sakusei_date
	,a.xingfan
	,b.[gnfm_kbn]
	,a.line_no	
	,b.q_w
	,b.q_l
	,b.h
	,b.w
	,b.l
	,b.y_w
	,b.y_l
	,a.dh	
	,a.dw